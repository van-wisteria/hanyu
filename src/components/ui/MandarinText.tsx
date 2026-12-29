import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useUserData } from '../../context/UserDataContext';
import { PinyinMode } from '../../types/app';

export interface MandarinTextProps {
  hanzi: string;
  pinyin: string;
  meaningId?: string;
  modeOverride?: PinyinMode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  align?: 'left' | 'center';
  className?: string;
}

const HANZI_SIZE: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'text-base',
  md: 'text-xl',
  lg: 'text-3xl',
  xl: 'text-5xl',
};

const PINYIN_SIZE: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'text-[11px]',
  md: 'text-xs',
  lg: 'text-sm',
  xl: 'text-base',
};

/**
 * Smart Gradual Pinyin Fading text component.
 * - always_show: renders Pinyin cleanly above Hanzi.
 * - tap_to_reveal: hides Pinyin until tapped; tapping Hanzi temporarily reveals Pinyin & meaning.
 * - hanzi_only: renders pure Hanzi without Pinyin distraction.
 */
export const MandarinText: React.FC<MandarinTextProps> = ({
  hanzi,
  pinyin,
  meaningId,
  modeOverride,
  size = 'md',
  align = 'left',
  className = '',
}) => {
  const { profile } = useUserData();
  const effectiveMode: PinyinMode = modeOverride ?? profile.pinyinMode;

  const [revealed, setRevealed] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Reset reveal state whenever Pinyin mode or text changes
  useEffect(() => {
    setRevealed(false);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [effectiveMode, hanzi]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleToggleReveal = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (effectiveMode !== 'tap_to_reveal') return;
    setRevealed((prev) => {
      const next = !prev;
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (next) {
        timerRef.current = window.setTimeout(() => {
          setRevealed(false);
        }, 4500);
      }
      return next;
    });
  };

  const alignClass = align === 'center' ? 'items-center text-center' : 'items-start text-left';

  if (effectiveMode === 'always_show') {
    return (
      <span className={`inline-flex flex-col ${alignClass} ${className}`}>
        <span className={`${PINYIN_SIZE[size]} font-semibold text-bamboo-600 leading-tight`}>
          {pinyin}
        </span>
        <span className={`font-hanzi ${HANZI_SIZE[size]} font-bold text-ink-900 leading-snug`}>
          {hanzi}
        </span>
      </span>
    );
  }

  if (effectiveMode === 'hanzi_only') {
    return (
      <span
        className={`inline-flex flex-col ${alignClass} ${className}`}
        aria-label={`${hanzi} (${pinyin})`}
      >
        <span className={`font-hanzi ${HANZI_SIZE[size]} font-bold text-ink-900 leading-snug`}>
          {hanzi}
        </span>
      </span>
    );
  }

  // tap_to_reveal mode: accessible button that temporarily reveals Pinyin & meaning
  return (
    <span className={`relative inline-flex flex-col ${alignClass} ${className}`}>
      <AnimatePresence>
        {revealed && (
          <motion.span
            initial={{ opacity: 0, y: 4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            role="status"
            className="mb-1 inline-flex flex-col rounded-xl bg-ink-900 text-cream-50 px-2.5 py-1.5 shadow-md text-center z-20"
          >
            <span className="text-xs font-bold text-honey-400 leading-tight">{pinyin}</span>
            {meaningId && (
              <span className="text-[11px] text-cream-100 leading-tight mt-0.5">{meaningId}</span>
            )}
          </motion.span>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={handleToggleReveal}
        aria-expanded={revealed}
        aria-label={`Ketuk untuk melihat Pinyin dari ${hanzi}`}
        className={`font-hanzi ${HANZI_SIZE[size]} font-bold text-ink-900 leading-snug underline decoration-dotted decoration-bamboo-400 underline-offset-4 hover:text-bamboo-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 rounded-lg px-0.5`}
      >
        {hanzi}
      </button>
    </span>
  );
};
