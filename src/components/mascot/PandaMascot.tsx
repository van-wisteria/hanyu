import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MANDARIN_GREETINGS } from '../../data/mascotData';
import { MascotGreeting, PandaMood } from '../../types/app';

interface PandaMascotProps {
  mood?: PandaMood;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  customSpeech?: MascotGreeting | null;
  showSpeechBubble?: boolean;
  onTap?: (greeting: MascotGreeting) => void;
  className?: string;
}

const SIZE_MAP = {
  sm: 120,
  md: 172,
  lg: 204,
};

export const PandaMascot: React.FC<PandaMascotProps> = ({
  mood = 'idle',
  size = 'lg',
  interactive = true,
  customSpeech = null,
  showSpeechBubble = true,
  onTap,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [isBlinking, setIsBlinking] = useState(false);
  const [tapBounceKey, setTapBounceKey] = useState(0);
  const [activeGreeting, setActiveGreeting] = useState<MascotGreeting | null>(
    customSpeech
  );
  const lastIndexRef = useRef<number>(-1);
  const dismissTimerRef = useRef<number | null>(null);

  // Sync external customSpeech when mood demo updates it
  useEffect(() => {
    if (customSpeech) {
      setActiveGreeting(customSpeech);
    }
  }, [customSpeech]);

  // Natural periodic eye blinking every 3.2 - 5.4 seconds
  useEffect(() => {
    if (prefersReducedMotion || mood === 'happy') {
      setIsBlinking(false);
      return;
    }

    let timeoutId: number;
    let closeId: number;

    const scheduleBlink = () => {
      const delay = 3200 + Math.random() * 2200;
      timeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        closeId = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 135);
      }, delay);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(closeId);
    };
  }, [mood, prefersReducedMotion]);

  // Clean up speech timer on unmount
  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, []);

  const pickRandomGreeting = useCallback((): MascotGreeting => {
    let nextIndex = Math.floor(Math.random() * MANDARIN_GREETINGS.length);
    if (nextIndex === lastIndexRef.current && MANDARIN_GREETINGS.length > 1) {
      nextIndex = (nextIndex + 1) % MANDARIN_GREETINGS.length;
    }
    lastIndexRef.current = nextIndex;
    return MANDARIN_GREETINGS[nextIndex];
  }, []);

  const handleTap = () => {
    if (!interactive) return;
    setTapBounceKey((k) => k + 1);
    const greeting = pickRandomGreeting();
    setActiveGreeting(greeting);
    onTap?.(greeting);

    if (dismissTimerRef.current) {
      window.clearTimeout(dismissTimerRef.current);
    }
    dismissTimerRef.current = window.setTimeout(() => {
      setActiveGreeting(null);
    }, 6500);
  };

  const dimension = SIZE_MAP[size];

  // Mood-specific body motion (breathing idle vs joyful jump vs gentle tilt)
  const bodyAnimation = prefersReducedMotion
    ? {}
    : mood === 'happy'
      ? {
          y: [0, -13, 0, -9, 0],
          scaleY: [1, 1.05, 0.94, 1.04, 1],
          scaleX: [1, 0.96, 1.05, 0.97, 1],
        }
      : mood === 'sad'
        ? {
            y: [0, 2.5, 0],
            scaleY: [1, 0.985, 1],
          }
        : {
            y: [0, -3.5, 0],
            scaleY: [1, 1.022, 1],
            scaleX: [1, 0.99, 1],
          };

  const bodyTransition =
    mood === 'happy'
      ? { duration: 1.05, repeat: Infinity, repeatDelay: 0.45, ease: 'easeInOut' as const }
      : { duration: 3.1, repeat: Infinity, ease: 'easeInOut' as const };

  const headTilt =
    mood === 'thinking' ? -5 : mood === 'sad' ? 4 : mood === 'artist' ? -3 : 0;

  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* Speech Bubble */}
      {showSpeechBubble && (
        <div className="min-h-[82px] w-full flex items-end justify-center mb-1.5 px-1">
          <AnimatePresence mode="wait">
            {activeGreeting ? (
              <motion.div
                key={`${activeGreeting.id}-${tapBounceKey}`}
                initial={{ opacity: 0, y: 8, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="relative max-w-[320px] w-full rounded-2xl bg-white border-2 border-cream-300 px-4 py-2.5 shadow-sm text-center"
              >
                <div className="flex items-baseline justify-center gap-2 flex-wrap">
                  <span className="font-hanzi text-lg font-bold text-ink-900 leading-snug">
                    {activeGreeting.hanzi}
                  </span>
                  <span className="text-xs font-semibold text-bamboo-600">
                    {activeGreeting.pinyin}
                  </span>
                </div>
                <p className="text-xs font-medium text-ink-700 mt-0.5 leading-relaxed">
                  {activeGreeting.meaningId}
                </p>
                {activeGreeting.culturalNote && (
                  <p className="text-[11px] text-ink-500 mt-1 pt-1 border-t border-cream-200 leading-snug">
                    {activeGreeting.culturalNote}
                  </p>
                )}
                {/* Speech bubble tail */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-cream-300 rotate-45"
                />
              </motion.div>
            ) : (
              <motion.p
                key="tap-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs font-medium text-ink-500 pb-2"
              >
                Ketuk Bao Laoshi untuk sapaan Mandarin
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Interactive Panda SVG Trigger */}
      <motion.button
        type="button"
        onClick={handleTap}
        disabled={!interactive}
        aria-label={`Bao Laoshi sedang dalam ekspresi ${mood}. Ketuk untuk menyapa.`}
        key={tapBounceKey}
        initial={tapBounceKey > 0 ? { scale: 0.9, rotate: -3 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 520, damping: 18 }}
        whileHover={interactive ? { scale: 1.03 } : undefined}
        whileTap={interactive ? { scale: 0.93 } : undefined}
        className={`relative flex items-center justify-center rounded-3xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bamboo-400/50 ${
          interactive ? 'cursor-pointer' : 'cursor-default'
        }`}
        style={{ width: dimension, height: dimension }}
      >
        <svg
          viewBox="0 0 220 220"
          width={dimension}
          height={dimension}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-hidden="true"
          className="overflow-visible"
        >
          {/* Soft ground shadow */}
          <motion.ellipse
            cx="110"
            cy="202"
            rx="54"
            ry="10"
            fill="#DFD3BE"
            animate={
              prefersReducedMotion
                ? {}
                : mood === 'happy'
                  ? { scaleX: [1, 0.72, 1.06, 0.8, 1], opacity: [0.85, 0.45, 0.9, 0.55, 0.85] }
                  : { scaleX: [1, 0.96, 1] }
            }
            transition={bodyTransition}
            style={{ transformOrigin: '110px 202px' }}
          />

          {/* Main Living Body Group */}
          <motion.g
            animate={bodyAnimation}
            transition={bodyTransition}
            style={{ transformOrigin: '110px 195px' }}
          >
            {/* Left & Right Chibi Feet */}
            <g>
              <ellipse
                cx="81"
                cy="189"
                rx="18"
                ry="12"
                fill="#222E28"
                stroke="#1A241F"
                strokeWidth="3.5"
              />
              <ellipse cx="81" cy="191" rx="7" ry="4.5" fill="#F4A5AB" />
              <circle cx="74" cy="184" r="2.3" fill="#F4A5AB" />
              <circle cx="81" cy="182.5" r="2.3" fill="#F4A5AB" />
              <circle cx="88" cy="184" r="2.3" fill="#F4A5AB" />

              <ellipse
                cx="139"
                cy="189"
                rx="18"
                ry="12"
                fill="#222E28"
                stroke="#1A241F"
                strokeWidth="3.5"
              />
              <ellipse cx="139" cy="191" rx="7" ry="4.5" fill="#F4A5AB" />
              <circle cx="132" cy="184" r="2.3" fill="#F4A5AB" />
              <circle cx="139" cy="182.5" r="2.3" fill="#F4A5AB" />
              <circle cx="146" cy="184" r="2.3" fill="#F4A5AB" />
            </g>

            {/* Torso (Chibi Round Belly) */}
            <path
              d="M 62 152 C 62 126, 82 118, 110 118 C 138 118, 158 126, 158 152 C 158 179, 140 192, 110 192 C 80 192, 62 179, 62 152 Z"
              fill="#FFFFFF"
              stroke="#1F2B24"
              strokeWidth="4"
            />
            {/* Soft belly cream shading */}
            <ellipse cx="110" cy="166" rx="34" ry="20" fill="#F8F2E6" />
            {/* Panda dark shoulder band */}
            <path
              d="M 66 144 C 70 126, 86 120, 110 120 C 134 120, 150 126, 154 144 C 142 150, 127 153, 110 153 C 93 153, 78 150, 66 144 Z"
              fill="#222E28"
            />

            {/* Signature Bamboo Scarf Collar */}
            <path
              d="M 79 138 Q 110 150 141 138 Q 137 148 110 152 Q 83 148 79 138 Z"
              fill="#2E9E5B"
              stroke="#1F2B24"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Tiny golden honey button on scarf */}
            <circle cx="110" cy="147" r="4.5" fill="#F5B700" stroke="#1F2B24" strokeWidth="2" />

            {/* LEFT ARM (varies by mood) */}
            <motion.g
              animate={
                mood === 'happy'
                  ? { rotate: [0, -14, 0] }
                  : mood === 'sad'
                    ? { rotate: 12 }
                    : { rotate: [0, 3, 0] }
              }
              transition={{ duration: mood === 'happy' ? 0.6 : 3, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '68px 142px' }}
            >
              {mood === 'happy' ? (
                <path
                  d="M 69 144 C 48 136, 36 116, 44 102 C 51 91, 66 100, 74 126 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              ) : (
                <path
                  d="M 69 138 C 51 144, 46 164, 57 172 C 67 178, 76 166, 76 150 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              )}
            </motion.g>

            {/* RIGHT ARM + PROPS (varies by mood) */}
            {mood === 'happy' && (
              <motion.g
                animate={prefersReducedMotion ? {} : { rotate: [0, 14, 0] }}
                transition={{ duration: 0.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '152px 142px' }}
              >
                <path
                  d="M 151 144 C 172 136, 184 116, 176 102 C 169 91, 154 100, 146 126 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </motion.g>
            )}

            {mood === 'idle' && (
              <motion.g
                animate={prefersReducedMotion ? {} : { rotate: [0, -5, 0] }}
                transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '152px 142px' }}
              >
                <path
                  d="M 151 138 C 169 144, 174 164, 163 172 C 153 178, 144 166, 144 150 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </motion.g>
            )}

            {mood === 'teacher' && (
              <motion.g
                animate={prefersReducedMotion ? {} : { rotate: [0, -7, 0] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '152px 142px' }}
              >
                {/* Raised explaining paw with mini bamboo pointer */}
                <line
                  x1="172"
                  y1="138"
                  x2="195"
                  y2="104"
                  stroke="#C99200"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <circle cx="195" cy="104" r="4" fill="#F5B700" stroke="#1F2B24" strokeWidth="2" />
                <path
                  d="M 150 140 C 166 135, 180 135, 178 148 C 176 158, 158 158, 148 152 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </motion.g>
            )}

            {mood === 'artist' && (
              <motion.g
                animate={
                  prefersReducedMotion
                    ? {}
                    : { rotate: [-6, 10, -4, 8, -6], y: [0, -3, 1, -2, 0] }
                }
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '154px 146px' }}
              >
                {/* Calligraphy Brush (毛笔) */}
                <g transform="translate(174, 134) rotate(-28)">
                  {/* Bamboo shaft */}
                  <rect
                    x="-4"
                    y="-38"
                    width="8"
                    height="56"
                    rx="3.5"
                    fill="#E2A93B"
                    stroke="#1F2B24"
                    strokeWidth="2.5"
                  />
                  {/* Bamboo nodes */}
                  <line x1="-4" y1="-18" x2="4" y2="-18" stroke="#9A6E00" strokeWidth="2" />
                  <line x1="-4" y1="2" x2="4" y2="2" stroke="#9A6E00" strokeWidth="2" />
                  {/* Brush tip with dark calligraphy ink */}
                  <path
                    d="M -4.5 -38 C -6 -48, -2 -57, 0 -61 C 2 -57, 6 -48, 4.5 -38 Z"
                    fill="#FBF6EB"
                    stroke="#1F2B24"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M -3.2 -49 C -2 -54, -0.8 -58, 0 -61 C 0.8 -58, 2 -54, 3.2 -49 Z"
                    fill="#1F2B24"
                  />
                </g>
                {/* Holding paw */}
                <path
                  d="M 150 140 C 166 135, 182 138, 179 152 C 176 163, 158 160, 148 152 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              </motion.g>
            )}

            {/* HEAD GROUP */}
            <motion.g
              animate={{ rotate: headTilt }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              style={{ transformOrigin: '110px 128px' }}
            >
              {/* Ears */}
              <motion.g
                animate={
                  mood === 'sad'
                    ? { rotate: -18, y: 7 }
                    : mood === 'happy'
                      ? { rotate: 6, y: -2 }
                      : mood === 'idle' && !prefersReducedMotion
                        ? { rotate: [0, -3, 0, 0, 0], y: 0 }
                        : { rotate: 0, y: 0 }
                }
                transition={
                  mood === 'idle' && !prefersReducedMotion
                    ? { duration: 4.5, repeat: Infinity, repeatDelay: 1.5 }
                    : { type: 'spring', stiffness: 280, damping: 18 }
                }
                style={{ transformOrigin: '62px 58px' }}
              >
                <circle
                  cx="58"
                  cy="54"
                  r="20"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                />
                <circle cx="58" cy="55" r="8.5" fill="#3A4941" />
              </motion.g>

              <motion.g
                animate={
                  mood === 'sad'
                    ? { rotate: 18, y: 7 }
                    : mood === 'happy'
                      ? { rotate: -6, y: -2 }
                      : mood === 'idle' && !prefersReducedMotion
                        ? { rotate: [0, 0, 0, 4, 0], y: 0 }
                        : { rotate: 0, y: 0 }
                }
                transition={
                  mood === 'idle' && !prefersReducedMotion
                    ? { duration: 4.5, repeat: Infinity, repeatDelay: 1.5 }
                    : { type: 'spring', stiffness: 280, damping: 18 }
                }
                style={{ transformOrigin: '158px 58px' }}
              >
                <circle
                  cx="162"
                  cy="54"
                  r="20"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                />
                <circle cx="162" cy="55" r="8.5" fill="#3A4941" />
              </motion.g>

              {/* Round Chibi Head */}
              <ellipse
                cx="110"
                cy="97"
                rx="64"
                ry="54"
                fill="#FFFFFF"
                stroke="#1F2B24"
                strokeWidth="4"
              />

              {/* Subtle Top Head Fur Tuft */}
              <path
                d="M 103 44 Q 108 35 113 42 Q 118 37 120 45"
                fill="#FFFFFF"
                stroke="#1F2B24"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Soft Chin Shading */}
              <path
                d="M 64 124 C 78 144, 142 144, 156 124 C 142 140, 78 140, 64 124 Z"
                fill="#F3EBDD"
              />

              {/* Classic Panda Eye Patches */}
              <ellipse
                cx="82"
                cy="96"
                rx="18"
                ry="14.5"
                transform="rotate(-14 82 96)"
                fill="#222E28"
              />
              <ellipse
                cx="138"
                cy="96"
                rx="18"
                ry="14.5"
                transform="rotate(14 138 96)"
                fill="#222E28"
              />

              {/* EYES (Dynamic by Mood + Natural Blink) */}
              {mood === 'happy' ? (
                <g>
                  <path
                    d="M 73 97 Q 82 86 91 97"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M 129 97 Q 138 86 147 97"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              ) : (
                <g>
                  {/* Left Eye */}
                  <motion.g
                    animate={{ scaleY: isBlinking ? 0.08 : 1 }}
                    transition={{ duration: 0.09 }}
                    style={{ transformOrigin: '83px 95px' }}
                  >
                    <circle cx="83" cy="95" r="7.5" fill="#111613" />
                    <circle
                      cx={mood === 'thinking' ? 86 : 85.5}
                      cy={mood === 'thinking' ? 91.5 : 92.5}
                      r="3"
                      fill="#FFFFFF"
                    />
                    <circle
                      cx={mood === 'thinking' ? 81.5 : 80.5}
                      cy="98"
                      r="1.4"
                      fill="#FFFFFF"
                      opacity="0.85"
                    />
                  </motion.g>

                  {/* Right Eye */}
                  <motion.g
                    animate={{ scaleY: isBlinking ? 0.08 : 1 }}
                    transition={{ duration: 0.09 }}
                    style={{ transformOrigin: '137px 95px' }}
                  >
                    <circle cx="137" cy="95" r="7.5" fill="#111613" />
                    <circle
                      cx={mood === 'thinking' ? 140 : 139.5}
                      cy={mood === 'thinking' ? 91.5 : 92.5}
                      r="3"
                      fill="#FFFFFF"
                    />
                    <circle
                      cx={mood === 'thinking' ? 135.5 : 134.5}
                      cy="98"
                      r="1.4"
                      fill="#FFFFFF"
                      opacity="0.85"
                    />
                  </motion.g>
                </g>
              )}

              {/* Expressive Eyebrows for Sad / Thinking */}
              {mood === 'sad' && (
                <g>
                  <path
                    d="M 70 79 L 91 75"
                    stroke="#1F2B24"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 150 79 L 129 75"
                    stroke="#1F2B24"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {mood === 'thinking' && (
                <g>
                  <path
                    d="M 71 78 Q 82 74 91 78"
                    stroke="#1F2B24"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 129 74 Q 139 69 149 74"
                    stroke="#1F2B24"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Rosy Coral Cheeks */}
              <ellipse
                cx="64"
                cy="112"
                rx="10.5"
                ry="6"
                fill="#FF7A7F"
                opacity={mood === 'happy' ? 0.72 : 0.45}
              />
              <ellipse
                cx="156"
                cy="112"
                rx="10.5"
                ry="6"
                fill="#FF7A7F"
                opacity={mood === 'happy' ? 0.72 : 0.45}
              />

              {/* Cute Nose */}
              <ellipse cx="110" cy="107" rx="8" ry="5.2" fill="#1F2B24" />
              <ellipse cx="108" cy="105.5" rx="2.5" ry="1.2" fill="#54665B" />

              {/* Mouth (Dynamic by Mood) */}
              {mood === 'happy' && (
                <g>
                  <path
                    d="M 97 115 Q 110 133 123 115 Z"
                    fill="#FF5A5F"
                    stroke="#1F2B24"
                    strokeWidth="3"
                    strokeLinejoin="round"
                  />
                  <path d="M 103 123 Q 110 119 117 123" fill="#FF9BA0" />
                </g>
              )}

              {mood === 'sad' && (
                <path
                  d="M 100 123 Q 110 116 120 123"
                  stroke="#1F2B24"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
              )}

              {mood === 'thinking' && (
                <path
                  d="M 104 119 Q 112 117 117 120"
                  stroke="#1F2B24"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  fill="none"
                />
              )}

              {(mood === 'idle' || mood === 'teacher' || mood === 'artist') && (
                <path
                  d="M 99 116 Q 104.5 123 110 117.5 Q 115.5 123 121 116"
                  stroke="#1F2B24"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              )}

              {/* TEACHER ACCESSORIES: Round Glasses + Studio Headphones */}
              {mood === 'teacher' && (
                <g>
                  {/* Headphone Arch */}
                  <path
                    d="M 42 86 C 42 36, 178 36, 178 86"
                    stroke="#2E9E5B"
                    strokeWidth="9"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M 42 86 C 42 36, 178 36, 178 86"
                    stroke="#1F2B24"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.22"
                  />
                  {/* Left & Right Earcups */}
                  <rect
                    x="33"
                    y="75"
                    width="15"
                    height="32"
                    rx="7.5"
                    fill="#F5B700"
                    stroke="#1F2B24"
                    strokeWidth="3"
                  />
                  <rect
                    x="172"
                    y="75"
                    width="15"
                    height="32"
                    rx="7.5"
                    fill="#F5B700"
                    stroke="#1F2B24"
                    strokeWidth="3"
                  />
                  {/* Round Vintage Glasses */}
                  <circle
                    cx="82"
                    cy="96"
                    r="18"
                    fill="rgba(255, 253, 248, 0.28)"
                    stroke="#C99200"
                    strokeWidth="3.8"
                  />
                  <circle
                    cx="138"
                    cy="96"
                    r="18"
                    fill="rgba(255, 253, 248, 0.28)"
                    stroke="#C99200"
                    strokeWidth="3.8"
                  />
                  <path
                    d="M 100 95 Q 110 91 120 95"
                    stroke="#C99200"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Lens glints */}
                  <path
                    d="M 72 86 L 78 82"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity="0.75"
                  />
                  <path
                    d="M 128 86 L 134 82"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity="0.75"
                  />
                </g>
              )}

              {/* SAD OVERLAY: Scratching Head Paw + Sweat Drop */}
              {mood === 'sad' && (
                <g>
                  <motion.path
                    d="M 157 74 C 157 74, 163 82, 163 86 C 163 89.5, 160.3 92, 157 92 C 153.7 92, 151 89.5, 151 86 C 151 82, 157 74, 157 74 Z"
                    fill="#7DD3FC"
                    stroke="#1F2B24"
                    strokeWidth="2.2"
                    animate={prefersReducedMotion ? {} : { y: [0, 5, 0], opacity: [0.95, 0.55, 0.95] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  />
                  <motion.g
                    animate={prefersReducedMotion ? {} : { rotate: [-6, 8, -6] }}
                    transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ transformOrigin: '160px 136px' }}
                  >
                    <path
                      d="M 150 140 C 176 126, 184 96, 168 78 C 160 70, 148 77, 153 89 C 160 104, 158 124, 146 135 Z"
                      fill="#222E28"
                      stroke="#1F2B24"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    />
                  </motion.g>
                </g>
              )}

              {/* THINKING OVERLAY: Paw on Chin */}
              {mood === 'thinking' && (
                <path
                  d="M 150 142 C 156 126, 142 117, 128 121 C 120 123, 120 135, 130 137 C 138 139, 143 145, 145 151 Z"
                  fill="#222E28"
                  stroke="#1F2B24"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
              )}
            </motion.g>

            {/* FLOATING CONTEXTUAL EFFECTS (Happy sparkles / Thinking dots / Artist Hanzi) */}
            {mood === 'happy' && (
              <g>
                <motion.path
                  d="M 30 56 L 33 48 L 36 56 L 44 59 L 36 62 L 33 70 L 30 62 L 22 59 Z"
                  fill="#F5B700"
                  animate={prefersReducedMotion ? {} : { scale: [0.85, 1.2, 0.85], opacity: [0.7, 1, 0.7] }}
                  transition={{ duration: 1.1, repeat: Infinity }}
                  style={{ transformOrigin: '33px 59px' }}
                />
                <motion.path
                  d="M 184 44 L 186.5 38 L 189 44 L 195 46.5 L 189 49 L 186.5 55 L 184 49 L 178 46.5 Z"
                  fill="#FF5A5F"
                  animate={prefersReducedMotion ? {} : { scale: [1.1, 0.8, 1.1], opacity: [1, 0.65, 1] }}
                  transition={{ duration: 1.1, repeat: Infinity }}
                  style={{ transformOrigin: '186.5px 46.5px' }}
                />
              </g>
            )}

            {mood === 'thinking' && (
              <g>
                <motion.circle
                  cx="176"
                  cy="68"
                  r="4"
                  fill="#F5B700"
                  stroke="#1F2B24"
                  strokeWidth="2"
                  animate={prefersReducedMotion ? {} : { opacity: [0.35, 1, 0.35], y: [0, -3, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0 }}
                />
                <motion.circle
                  cx="187"
                  cy="54"
                  r="5.5"
                  fill="#F5B700"
                  stroke="#1F2B24"
                  strokeWidth="2"
                  animate={prefersReducedMotion ? {} : { opacity: [0.35, 1, 0.35], y: [0, -4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.25 }}
                />
                <motion.circle
                  cx="200"
                  cy="38"
                  r="7.5"
                  fill="#FFFDF8"
                  stroke="#1F2B24"
                  strokeWidth="2.4"
                  animate={prefersReducedMotion ? {} : { opacity: [0.45, 1, 0.45], y: [0, -4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
                />
              </g>
            )}

            {mood === 'artist' && (
              <motion.g
                animate={prefersReducedMotion ? {} : { y: [0, -4, 0], opacity: [0.75, 1, 0.75] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <rect
                  x="177"
                  y="32"
                  width="30"
                  height="30"
                  rx="9"
                  fill="#FFFDF8"
                  stroke="#2E9E5B"
                  strokeWidth="2.5"
                />
                <text
                  x="192"
                  y="53"
                  textAnchor="middle"
                  fill="#1F2B24"
                  fontSize="17"
                  fontWeight="700"
                  className="font-hanzi"
                >
                  永
                </text>
              </motion.g>
            )}
          </motion.g>
        </svg>
      </motion.button>
    </div>
  );
};

/**
 * Compact Bao Laoshi chibi head SVG for the Floating Action Button & Profile avatar.
 */
export const PandaMiniAvatar: React.FC<{ size?: number; className?: string }> = ({
  size = 36,
  className = '',
}) => (
  <svg
    viewBox="0 0 80 80"
    width={size}
    height={size}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    {/* Ears */}
    <circle cx="19" cy="21" r="10.5" fill="#222E28" stroke="#1F2B24" strokeWidth="2.5" />
    <circle cx="61" cy="21" r="10.5" fill="#222E28" stroke="#1F2B24" strokeWidth="2.5" />
    {/* Head */}
    <ellipse cx="40" cy="43" rx="28" ry="24" fill="#FFFFFF" stroke="#1F2B24" strokeWidth="3" />
    {/* Eye patches */}
    <ellipse cx="28" cy="42" rx="8" ry="6.5" transform="rotate(-14 28 42)" fill="#222E28" />
    <ellipse cx="52" cy="42" rx="8" ry="6.5" transform="rotate(14 52 42)" fill="#222E28" />
    {/* Eyes */}
    <circle cx="29" cy="41.5" r="3" fill="#111613" />
    <circle cx="30" cy="40.3" r="1.2" fill="#FFFFFF" />
    <circle cx="51" cy="41.5" r="3" fill="#111613" />
    <circle cx="52" cy="40.3" r="1.2" fill="#FFFFFF" />
    {/* Cheeks */}
    <ellipse cx="20" cy="49" rx="4.5" ry="2.6" fill="#FF7A7F" opacity="0.55" />
    <ellipse cx="60" cy="49" rx="4.5" ry="2.6" fill="#FF7A7F" opacity="0.55" />
    {/* Nose & Smile */}
    <ellipse cx="40" cy="47.5" rx="3.8" ry="2.5" fill="#1F2B24" />
    <path
      d="M 35 52 Q 37.5 55.5 40 52.8 Q 42.5 55.5 45 52"
      stroke="#1F2B24"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
