import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Lightbulb, Turtle, Volume2 } from 'lucide-react';
import { VocabItem } from '../../types/app';
import {
  playMandarinAudio,
  stopAllAudio,
} from '../../utils/audioPlayer';
import { MandarinText } from '../ui/MandarinText';
import { TactileButton } from '../ui/TactileButton';

interface LexicalWarmupStageProps {
  vocabulary: VocabItem[];
  onCompleteStage: () => void;
  onCardStepChange?: (index: number) => void;
}

export const LexicalWarmupStage: React.FC<LexicalWarmupStageProps> = ({
  vocabulary,
  onCompleteStage,
  onCardStepChange,
}) => {
  const [cardIndex, setCardIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState<'word' | 'slow' | 'sentence' | null>(null);

  const current = vocabulary[cardIndex];
  const isLast = cardIndex === vocabulary.length - 1;

  useEffect(() => {
    onCardStepChange?.(cardIndex);
    stopAllAudio();
    setIsSpeaking(null);
  }, [cardIndex, onCardStepChange]);

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  if (!current) return null;

  const handlePlayWord = (slow = false) => {
    void playMandarinAudio(current.hanzi, undefined, {
      rate: slow ? 0.72 : 1.0,
      lang: 'zh-CN',
      voice: 'Puck',
      stylePreset: 'mandarin_tutor',
      onLoading: () => setIsSpeaking(slow ? 'slow' : 'word'),
      onStart: () => setIsSpeaking(slow ? 'slow' : 'word'),
      onEnd: () => setIsSpeaking(null),
    });
  };

  const handlePlayExample = () => {
    void playMandarinAudio(current.exampleSentence.hanzi, undefined, {
      rate: 0.96,
      lang: 'zh-CN',
      voice: 'Puck',
      stylePreset: 'mandarin_tutor',
      onLoading: () => setIsSpeaking('sentence'),
      onStart: () => setIsSpeaking('sentence'),
      onEnd: () => setIsSpeaking(null),
    });
  };

  return (
    <div className="flex-1 flex flex-col justify-between gap-4 pb-6">
      <div className="space-y-4">
        {/* Stage Header */}
        <div className="flex items-baseline justify-between px-1">
          <div>
            <p className="text-xs font-bold text-bamboo-600">
              Tahap 1 · Kosakata &amp; Radikal
            </p>
            <h2 className="text-lg font-extrabold text-ink-900">
              Kenali Bentuk &amp; Nada
            </h2>
          </div>
          <span className="text-xs font-bold text-ink-500 tabular-nums">
            Kartu {cardIndex + 1} / {vocabulary.length}
          </span>
        </div>

        {/* Interactive Vocabulary Card */}
        <AnimatePresence mode="wait">
          <motion.article
            key={current.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl bg-white border-2 border-cream-300 p-5 space-y-4"
          >
            {/* Primary Hanzi + Meaning + Audio */}
            <div className="text-center space-y-2 pb-3 border-b border-cream-200">
              <p className="text-xs font-semibold text-ink-500">
                {current.toneLabel} · {current.strokes} Goresan
              </p>

              <div className="py-1 flex justify-center">
                <MandarinText
                  hanzi={current.hanzi}
                  pinyin={current.pinyin}
                  meaningId={current.meaningId}
                  size="xl"
                  align="center"
                />
              </div>

              <p className="text-base font-extrabold text-ink-900">
                {current.meaningId}
              </p>

              {/* Audio Controls */}
              <div className="flex items-center justify-center gap-2 pt-2">
                <TactileButton
                  variant="bamboo"
                  size="sm"
                  onClick={() => handlePlayWord(false)}
                  aria-label={`Putar pengucapan ${current.hanzi}`}
                >
                  <Volume2 className={`w-4 h-4 ${isSpeaking === 'word' ? 'animate-pulse' : ''}`} />
                  <span>{isSpeaking === 'word' ? 'Memutar...' : 'Dengarkan'}</span>
                </TactileButton>

                <TactileButton
                  variant="cream"
                  size="sm"
                  onClick={() => handlePlayWord(true)}
                  aria-label={`Putar pengucapan pelan ${current.hanzi}`}
                >
                  <Turtle className="w-4 h-4 text-bamboo-600" />
                  <span>{isSpeaking === 'slow' ? 'Pelan...' : 'Pelan'}</span>
                </TactileButton>
              </div>
            </div>

            {/* Radical & Phonetic Decomposition */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-cream-50 border border-cream-300 p-3">
                <p className="font-semibold text-ink-500">Radikal Inti</p>
                <p className="font-bold text-ink-900 mt-1 leading-snug">
                  {current.radical}
                </p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-300 p-3">
                <p className="font-semibold text-ink-500">Komponen Fonetik</p>
                <p className="font-bold text-ink-900 mt-1 leading-snug">
                  {current.phoneticComponent}
                </p>
              </div>
            </div>

            {/* Visual Mnemonic */}
            <div className="rounded-2xl bg-honey-50 border-2 border-honey-200 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-honey-700">
                <Lightbulb className="w-4 h-4 text-honey-600 shrink-0" />
                <span>Jembatan Keledai Visual</span>
              </div>
              <p className="text-xs text-ink-700 leading-relaxed">
                {current.mnemonic}
              </p>
            </div>

            {/* Example Sentence */}
            <div className="rounded-2xl bg-bamboo-50/70 border border-bamboo-200 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] font-bold text-bamboo-700">Contoh Kalimat</p>
                <MandarinText
                  hanzi={current.exampleSentence.hanzi}
                  pinyin={current.exampleSentence.pinyin}
                  meaningId={current.exampleSentence.meaningId}
                  size="sm"
                />
                <p className="text-xs text-ink-600 mt-0.5">
                  {current.exampleSentence.meaningId}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePlayExample}
                aria-label={`Putar contoh kalimat ${current.exampleSentence.hanzi}`}
                className="w-11 h-11 rounded-2xl bg-white border-2 border-bamboo-300 border-b-4 active:border-b-2 active:translate-y-[2px] flex items-center justify-center text-bamboo-600 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500"
              >
                <Volume2 className={`w-5 h-5 ${isSpeaking === 'sentence' ? 'animate-pulse' : ''}`} />
              </button>
            </div>
          </motion.article>
        </AnimatePresence>
      </div>

      {/* Bottom Step Navigation */}
      <div className="w-full flex items-center gap-2 pt-2 pb-16">
        {cardIndex > 0 && (
          <TactileButton
            variant="cream"
            size="md"
            onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
            aria-label="Kartu kosakata sebelumnya"
            className="min-h-[50px] px-3.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Kembali</span>
          </TactileButton>
        )}
        <TactileButton
          variant="bamboo"
          size="md"
          onClick={() => {
            if (isLast) {
              onCompleteStage();
            } else {
              setCardIndex((i) => Math.min(vocabulary.length - 1, i + 1));
            }
          }}
          className="flex-1 min-w-0 min-h-[50px] px-4 text-sm sm:text-base"
        >
          <span className="truncate">
            {isLast ? 'Lanjut ke Teacher Talk' : 'Kosakata Berikutnya'}
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </TactileButton>
      </div>
    </div>
  );
};
