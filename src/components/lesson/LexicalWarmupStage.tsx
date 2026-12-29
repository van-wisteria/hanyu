import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Lightbulb,
  PenTool,
  Turtle,
  Volume2,
} from 'lucide-react';
import { VocabItem } from '../../types/app';
import { VocabItemV2 } from '../../types/curriculum';
import {
  playMandarinAudio,
  stopAllAudio,
} from '../../utils/audioPlayer';
import { MandarinText } from '../ui/MandarinText';
import { TactileButton } from '../ui/TactileButton';

interface LexicalWarmupStageProps {
  vocabulary: (VocabItem | VocabItemV2)[];
  onCompleteStage: () => void;
  onCardStepChange?: (index: number) => void;
  sessionLabel?: string;
  sessionTitle?: string;
  nextButtonLabel?: string;
}

function isVocabV2(item: VocabItem | VocabItemV2): item is VocabItemV2 {
  return 'hanziTrack' in item;
}

export const LexicalWarmupStage: React.FC<LexicalWarmupStageProps> = ({
  vocabulary,
  onCompleteStage,
  onCardStepChange,
  sessionLabel = 'Sesi 1 · Kosakata & Radikal',
  sessionTitle = 'Kenali Bentuk & Nada',
  nextButtonLabel = 'Lanjut ke Teacher Talk',
}) => {
  const [cardIndex, setCardIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState<'word' | 'slow' | 'sentence' | null>(null);

  // Reset card index when switching between Kosakata A and Kosakata B
  const sliceKey = vocabulary[0]?.id ?? '';
  useEffect(() => {
    setCardIndex(0);
  }, [sliceKey]);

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

  const v2 = isVocabV2(current) ? current : null;

  const handlePlayWord = (slow = false) => {
    void playMandarinAudio(current.hanzi, current.audioUrl, {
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
    void playMandarinAudio(current.exampleSentence.hanzi, current.exampleSentence.audioUrl, {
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
              {sessionLabel}
            </p>
            <h2 className="text-lg font-extrabold text-ink-900">
              {sessionTitle}
            </h2>
          </div>
          <span className="text-xs font-bold text-ink-500 tabular-nums">
            Kartu {cardIndex + 1} / {vocabulary.length}
          </span>
        </div>

        {/* Interactive Vocabulary Card — 2-column on desktop */}
        <AnimatePresence mode="wait">
          <motion.article
            key={current.id}
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -18 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-3xl bg-white border-2 border-cream-300 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6 items-start"
          >
            {/* Left Column: Primary Hanzi + Meaning + Audio */}
            <div className="text-center space-y-2 pb-4 lg:pb-0 border-b lg:border-b-0 lg:border-r border-cream-200 lg:pr-6 lg:flex lg:flex-col lg:justify-center lg:min-h-[260px]">
              <div className="flex items-center justify-center flex-wrap gap-1.5">
                <p className="text-xs font-semibold text-ink-500">
                  {current.toneLabel} · {current.strokes} Goresan
                </p>
                {v2 && (
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-lg border ${
                      v2.hanziTrack === 'read_and_write'
                        ? 'bg-honey-50 border-honey-300 text-honey-700'
                        : 'bg-bamboo-50 border-bamboo-200 text-bamboo-700'
                    }`}
                  >
                    {v2.hanziTrack === 'read_and_write' ? (
                      <>
                        <PenTool className="w-3 h-3" />
                        Tulis Aktif
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-3 h-3" />
                        Fokus Baca
                      </>
                    )}
                  </span>
                )}
              </div>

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

            {/* Right Column: Anatomy, Mnemonic, Collocations & Example */}
            <div className="space-y-4">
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

            {/* Common Mistake Note (UnitDataV2) */}
            {v2?.commonMistakeNoteId && (
              <div className="rounded-2xl bg-coral-50 border border-coral-200 p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-coral-600 shrink-0 mt-0.5" />
                <p className="text-xs text-coral-700 leading-relaxed font-medium">
                  {v2.commonMistakeNoteId}
                </p>
              </div>
            )}

            {/* Collocations (UnitDataV2) */}
            {v2 && v2.collocations.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-ink-500 px-0.5">
                  Gabungan Kata Sering Dipakai
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {v2.collocations.slice(0, 2).map((col) => (
                    <button
                      key={col.hanzi}
                      type="button"
                      onClick={() => void playMandarinAudio(col.hanzi, undefined, { rate: 0.92 })}
                      className="rounded-xl bg-cream-50 border border-cream-300 hover:bg-bamboo-50 px-2.5 py-2 text-left cursor-pointer transition-colors"
                    >
                      <p className="font-hanzi text-sm font-bold text-ink-900 leading-tight">
                        {col.hanzi}
                      </p>
                      <p className="text-[10px] font-semibold text-bamboo-700 mt-0.5">
                        {col.pinyin} · <span className="text-ink-500 font-medium">{col.meaningId}</span>
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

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
            {isLast ? nextButtonLabel : 'Kosakata Berikutnya'}
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </TactileButton>
      </div>
    </div>
  );
};
