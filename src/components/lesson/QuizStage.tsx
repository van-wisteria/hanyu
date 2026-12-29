import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  RotateCcw,
  Turtle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useLearningContext } from '../../context/LearningContext';
import {
  AudioChoiceExercise,
  ErrorSpottingExercise,
  HanziStrokePracticeExercise,
  PandaMood,
  QuizAttemptOutcome,
  QuizExercise,
  SentenceBuilderExercise,
} from '../../types/app';
import { playMandarinAudio, stopAllAudio } from '../../utils/audioPlayer';
import {
  checkAudioChoice,
  checkErrorSpotting,
  checkSentenceOrder,
} from '../../utils/lessonHelpers';
import {
  StrokeOrderCanvas,
  StrokePracticeResult,
} from '../hanzi/StrokeOrderCanvas';
import { PandaMascot } from '../mascot/PandaMascot';
import { MandarinText } from '../ui/MandarinText';
import { TactileButton } from '../ui/TactileButton';

interface QuizStageProps {
  exercises: QuizExercise[];
  hearts: number;
  onAnswerEvaluated: (outcome: QuizAttemptOutcome) => void;
  onRefillHearts: () => void;
  onCompleteAll: (outcomes: QuizAttemptOutcome[]) => void;
  onQuestionIndexChange?: (index: number) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const QuizStage: React.FC<QuizStageProps> = ({
  exercises,
  hearts,
  onAnswerEvaluated,
  onRefillHearts,
  onCompleteAll,
  onQuestionIndexChange,
}) => {
  const { openLaoshiChat } = useLearningContext();
  const [questionIndex, setQuestionIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<QuizAttemptOutcome[]>([]);
  const [mascotMood, setMascotMood] = useState<PandaMood>('thinking');
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    message: string;
    detail: string;
  } | null>(null);

  // Per-type answer state
  const [selectedAudioOption, setSelectedAudioOption] = useState<number | null>(null);
  const [selectedTileIds, setSelectedTileIds] = useState<string[]>([]);
  const [selectedSegmentIdx, setSelectedSegmentIdx] = useState<number | null>(null);
  const [selectedFixOption, setSelectedFixOption] = useState<number | null>(null);
  const [strokeResult, setStrokeResult] = useState<StrokePracticeResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const exercise = exercises[questionIndex];

  useEffect(() => {
    onQuestionIndexChange?.(questionIndex);
    setSelectedAudioOption(null);
    setSelectedTileIds([]);
    setSelectedSegmentIdx(null);
    setSelectedFixOption(null);
    setStrokeResult(null);
    setFeedback(null);
    setMascotMood(exercise?.type === 'hanzi_stroke_practice' ? 'artist' : 'thinking');
    stopAllAudio();
  }, [questionIndex, onQuestionIndexChange, exercise?.type]);

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  if (!exercise) return null;

  const isStage4 = exercise.stage === '4_controlled_production';
  const stageBadge = isStage4 ? 'Tahap 4 · Produksi Aktif' : 'Tahap 3 · Pengenalan Audio';
  const typeLabel =
    exercise.type === 'audio_choice'
      ? 'Pilihan Audio'
      : exercise.type === 'sentence_builder'
        ? 'Rakit Kalimat'
        : exercise.type === 'hanzi_stroke_practice'
          ? 'Tulis Hanzi'
          : 'Temukan Kesalahan';

  const canCheck =
    !feedback &&
    ((exercise.type === 'audio_choice' && selectedAudioOption !== null) ||
      (exercise.type === 'sentence_builder' && selectedTileIds.length > 0) ||
      (exercise.type === 'error_spotting' &&
        selectedSegmentIdx !== null &&
        selectedFixOption !== null) ||
      (exercise.type === 'hanzi_stroke_practice' && strokeResult !== null));

  const handlePlayPromptAudio = (text: string, _audioUrl?: string, slow = false) => {
    void playMandarinAudio(text, undefined, {
      rate: slow ? 0.72 : 1.0,
      lang: 'zh-CN',
      voice: 'Puck',
      stylePreset: 'mandarin_tutor',
      onLoading: () => setIsSpeaking(true),
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleCheckAnswer = () => {
    if (!canCheck || feedback) return;

    let isCorrect = false;
    let userAnswer = '';
    let correctAnswer = '';

    if (exercise.type === 'audio_choice') {
      isCorrect = checkAudioChoice(selectedAudioOption!, exercise.correctIndex);
      const picked = exercise.options[selectedAudioOption!];
      const right = exercise.options[exercise.correctIndex];
      userAnswer = picked
        ? `${picked.label}${picked.sublabel ? ` (${picked.sublabel})` : ''}`
        : '';
      correctAnswer = right
        ? `${right.label}${right.sublabel ? ` (${right.sublabel})` : ''}`
        : '';
    } else if (exercise.type === 'sentence_builder') {
      const selectedTokens = selectedTileIds
        .map((id) => exercise.wordBank.find((w) => w.id === id)?.hanzi || '')
        .filter(Boolean);
      isCorrect = checkSentenceOrder(selectedTokens, exercise.correctOrder);
      userAnswer = selectedTokens.join('');
      correctAnswer = `${exercise.correctOrder.join('')} (${exercise.spokenPinyin})`;
    } else if (exercise.type === 'error_spotting') {
      isCorrect = checkErrorSpotting(selectedSegmentIdx, selectedFixOption, exercise);
      const pickedSeg =
        selectedSegmentIdx !== null ? exercise.segments[selectedSegmentIdx]?.hanzi : '';
      const pickedFix =
        selectedFixOption !== null
          ? exercise.correctionOptions[selectedFixOption]?.label
          : '';
      userAnswer = `Pilih "${pickedSeg}" → ${pickedFix}`;
      correctAnswer = `${exercise.correctedSentenceHanzi} (${exercise.correctedSentencePinyin})`;
    } else if (exercise.type === 'hanzi_stroke_practice' && strokeResult) {
      isCorrect = true;
      userAnswer = `Menulis ${strokeResult.character} (${strokeResult.totalStrokes} goresan, ${strokeResult.totalMistakes} koreksi)`;
      correctAnswer = `${exercise.character} (${exercise.pinyin} — ${exercise.meaningId})`;
    }

    const xpEarned = isCorrect ? 10 : 0;
    const outcome: QuizAttemptOutcome = {
      exerciseId: exercise.id,
      exerciseType: exercise.type,
      isCorrect,
      vocabId: exercise.vocabId,
      xpEarned,
      prompt: exercise.prompt,
      userAnswer,
      correctAnswer,
      explanation: exercise.explanation,
    };

    setMascotMood(isCorrect ? 'happy' : 'sad');
    setFeedback({
      isCorrect,
      message: isCorrect ? '太棒了！Jawabanmu tepat (+10 XP)' : 'Hampir tepat! (-1 Heart)',
      detail: isCorrect
        ? exercise.explanation
        : `${exercise.mascotHint} ${exercise.explanation}`,
    });

    setOutcomes((prev) => [...prev, outcome]);
    onAnswerEvaluated(outcome);
  };

  const handleStrokePracticeFinished = (result: StrokePracticeResult) => {
    if (feedback || exercise.type !== 'hanzi_stroke_practice') return;
    setStrokeResult(result);

    const isClean = result.totalMistakes <= Math.max(2, result.totalStrokes);
    const xpEarned = isClean ? 10 : 6;
    const outcome: QuizAttemptOutcome = {
      exerciseId: exercise.id,
      exerciseType: exercise.type,
      isCorrect: true,
      vocabId: exercise.vocabId,
      xpEarned,
      prompt: exercise.prompt,
      userAnswer: `Menulis ${result.character} (${result.totalStrokes} goresan, ${result.totalMistakes} koreksi)`,
      correctAnswer: `${exercise.character} (${exercise.pinyin} — ${exercise.meaningId})`,
      explanation: exercise.explanation,
    };

    setMascotMood('happy');
    setFeedback({
      isCorrect: true,
      message:
        result.totalMistakes === 0
          ? `太棒了！Goresan ${result.character} sempurna (+${xpEarned} XP)`
          : `Mantap! Karakter ${result.character} selesai ditulis (+${xpEarned} XP)`,
      detail: exercise.explanation,
    });

    setOutcomes((prev) => [...prev, outcome]);
    onAnswerEvaluated(outcome);
  };

  const handleNextQuestion = () => {
    const isLast = questionIndex >= exercises.length - 1;
    if (isLast) {
      onCompleteAll(outcomes);
    } else {
      setQuestionIndex((i) => i + 1);
    }
  };

  // Out-of-hearts gentle recovery state
  if (hearts <= 0 && !feedback) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-4">
        <PandaMascot mood="sad" size="md" interactive={false} showSpeechBubble={false} />
        <div className="space-y-1.5 max-w-[300px]">
          <h2 className="text-xl font-extrabold text-ink-900">
            Hearts Habis Sementara
          </h2>
          <p className="text-xs text-ink-500 leading-relaxed">
            Tidak apa-apa! Belajar bahasa butuh banyak percobaan. Isi ulang Hearts secara gratis untuk melanjutkan kuis bersama Bao Laoshi.
          </p>
        </div>
        <TactileButton variant="coral" size="lg" onClick={onRefillHearts}>
          <Heart className="w-4 h-4 fill-white" />
          <span>Isi Ulang 5 Hearts</span>
        </TactileButton>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col justify-between gap-4 pb-6">
      <div className="space-y-4">
        {/* Stage & Question Meta */}
        <div className="flex items-baseline justify-between px-1">
          <p className="text-xs font-bold text-bamboo-600">
            {stageBadge} · {typeLabel}
          </p>
          <span className="text-xs font-bold text-ink-500 tabular-nums">
            Soal {questionIndex + 1} / {exercises.length}
          </span>
        </div>

        {/* Bao Laoshi Real-Time Reaction Strip */}
        <div className="rounded-3xl bg-cream-100 border-2 border-cream-300 px-3.5 py-2.5 flex items-center gap-3">
          <div className="shrink-0 -my-2">
            <PandaMascot
              mood={mascotMood}
              size="sm"
              interactive={false}
              showSpeechBubble={false}
              className="scale-[0.74] -m-3"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-ink-900 leading-snug">
              {exercise.prompt}
            </p>
            <p className="text-[11px] font-medium text-ink-500 mt-1 leading-snug">
              {feedback
                ? feedback.isCorrect
                  ? 'Bao Laoshi melompat senang!'
                  : 'Bao Laoshi siap bantu perbaiki!'
                : `Tips: ${exercise.mascotHint}`}
            </p>
          </div>
        </div>

        {/* Dynamic Quiz Body */}
        <AnimatePresence mode="wait">
          <motion.div
            key={exercise.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="space-y-3"
          >
            {exercise.type === 'audio_choice' && (
              <AudioChoiceBody
                exercise={exercise}
                selectedOption={selectedAudioOption}
                isLocked={Boolean(feedback)}
                isSpeaking={isSpeaking}
                onSelect={setSelectedAudioOption}
                onPlay={(slow) =>
                  handlePlayPromptAudio(exercise.spokenText, exercise.audioUrl, slow)
                }
              />
            )}

            {exercise.type === 'sentence_builder' && (
              <SentenceBuilderBody
                exercise={exercise}
                selectedTileIds={selectedTileIds}
                isLocked={Boolean(feedback)}
                onAddTile={(id) => setSelectedTileIds((prev) => [...prev, id])}
                onRemoveTile={(id) =>
                  setSelectedTileIds((prev) => prev.filter((item) => item !== id))
                }
                onReset={() => setSelectedTileIds([])}
              />
            )}

            {exercise.type === 'error_spotting' && (
              <ErrorSpottingBody
                exercise={exercise}
                selectedSegmentIdx={selectedSegmentIdx}
                selectedOptionIdx={selectedFixOption}
                isLocked={Boolean(feedback)}
                onSelectSegment={(idx) => {
                  setSelectedSegmentIdx(idx);
                  setSelectedFixOption(null);
                }}
                onSelectFix={setSelectedFixOption}
              />
            )}

            {exercise.type === 'hanzi_stroke_practice' && (
              <HanziStrokePracticeBody
                exercise={exercise}
                isLocked={Boolean(feedback)}
                isSpeaking={isSpeaking}
                onPlayAudio={() => handlePlayPromptAudio(exercise.character, undefined, false)}
                onMoodChange={setMascotMood}
                onPracticeComplete={handleStrokePracticeFinished}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Action / Feedback Drawer */}
      <div className="pt-2">
        <AnimatePresence mode="wait">
          {feedback ? (
            <motion.div
              key="feedback"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className={`rounded-3xl border-2 p-4 space-y-3 ${
                feedback.isCorrect
                  ? 'bg-bamboo-50 border-bamboo-400'
                  : 'bg-coral-50 border-coral-400'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-bamboo-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-coral-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-extrabold ${
                      feedback.isCorrect ? 'text-bamboo-700' : 'text-coral-700'
                    }`}
                  >
                    {feedback.message}
                  </p>
                  <p className="text-xs text-ink-700 mt-1 leading-relaxed">
                    {feedback.detail}
                  </p>
                  {exercise.type === 'sentence_builder' && !feedback.isCorrect && (
                    <p className="text-xs font-bold text-ink-900 mt-1.5 font-hanzi">
                      Jawaban benar: {exercise.correctOrder.join('')} ({exercise.spokenPinyin})
                    </p>
                  )}
                  {exercise.type === 'error_spotting' && (
                    <p className="text-xs font-bold text-ink-900 mt-1.5 font-hanzi">
                      Kalimat tepat: {exercise.correctedSentenceHanzi} ({exercise.correctedSentencePinyin})
                    </p>
                  )}
                </div>
              </div>

              {!feedback.isCorrect && (
                <button
                  type="button"
                  onClick={openLaoshiChat}
                  className="w-full min-h-[42px] rounded-2xl bg-white border-2 border-coral-300 hover:bg-coral-100/50 px-3.5 py-2 flex items-center justify-center gap-2 text-xs font-extrabold text-coral-700 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Tanya Bao Laoshi kenapa jawabanku salah</span>
                </button>
              )}

              <TactileButton
                variant={feedback.isCorrect ? 'bamboo' : 'coral'}
                size="lg"
                fullWidth
                onClick={handleNextQuestion}
              >
                {questionIndex >= exercises.length - 1
                  ? 'Lanjut ke Tahap 5: Video Immersion'
                  : 'Soal Berikutnya'}
              </TactileButton>
            </motion.div>
          ) : exercise.type === 'hanzi_stroke_practice' ? (
            <div className="rounded-2xl bg-cream-100 border border-cream-300 px-4 py-3 text-center">
              <p className="text-xs font-bold text-ink-600">
                Selesaikan seluruh {exercise.strokes} goresan karakter{' '}
                <span className="font-hanzi text-ink-900">{exercise.character}</span> di kanvas untuk melanjutkan.
              </p>
            </div>
          ) : (
            <TactileButton
              key="check-btn"
              variant="bamboo"
              size="lg"
              fullWidth
              disabled={!canCheck}
              onClick={handleCheckAnswer}
            >
              Periksa Jawaban
            </TactileButton>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/* ---------- Sub-component 1: Audio Choice ---------- */
const AudioChoiceBody: React.FC<{
  exercise: AudioChoiceExercise;
  selectedOption: number | null;
  isLocked: boolean;
  isSpeaking: boolean;
  onSelect: (index: number) => void;
  onPlay: (slow: boolean) => void;
}> = ({ exercise, selectedOption, isLocked, isSpeaking, onSelect, onPlay }) => (
  <div className="space-y-3.5">
    {/* Audio Play Panel */}
    <div className="rounded-3xl bg-white border-2 border-cream-300 p-4 flex items-center justify-center gap-3">
      <TactileButton
        variant="bamboo"
        size="lg"
        onClick={() => onPlay(false)}
        aria-label="Putar audio soal Mandarin"
      >
        <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
        <span>{isSpeaking ? 'Memutar Audio...' : 'Putar Audio'}</span>
      </TactileButton>
      <TactileButton
        variant="cream"
        size="lg"
        onClick={() => onPlay(true)}
        aria-label="Putar audio soal lebih pelan"
      >
        <Turtle className="w-5 h-5 text-bamboo-600" />
        <span>Pelan</span>
      </TactileButton>
    </div>

    {/* Options */}
    <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban audio">
      {exercise.options.map((opt, idx) => {
        const isSelected = selectedOption === idx;
        const isCorrectReveal = isLocked && idx === exercise.correctIndex;
        const isWrongPicked = isLocked && isSelected && idx !== exercise.correctIndex;

        let cardClass = 'bg-white border-cream-300 text-ink-900 hover:bg-cream-50';
        if (isCorrectReveal) {
          cardClass = 'bg-bamboo-50 border-bamboo-500 text-bamboo-700';
        } else if (isWrongPicked) {
          cardClass = 'bg-coral-50 border-coral-500 text-coral-700';
        } else if (isSelected) {
          cardClass = 'bg-bamboo-50/70 border-bamboo-500 text-ink-900';
        }

        return (
          <button
            key={idx}
            type="button"
            disabled={isLocked}
            onClick={() => onSelect(idx)}
            aria-pressed={isSelected}
            className={`w-full min-h-[56px] rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] px-4 py-3 flex items-center gap-3 text-left transition-all cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${cardClass}`}
          >
            <span
              className={`w-8 h-8 rounded-xl border font-display text-xs font-extrabold flex items-center justify-center shrink-0 ${
                isSelected || isCorrectReveal
                  ? 'bg-bamboo-500 border-bamboo-600 text-white'
                  : 'bg-cream-100 border-cream-300 text-ink-600'
              }`}
            >
              {OPTION_LETTERS[idx]}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug">{opt.label}</p>
              {opt.sublabel && (
                <p className="text-xs text-ink-500 font-hanzi mt-0.5">{opt.sublabel}</p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  </div>
);

/* ---------- Sub-component 2: Sentence Builder ---------- */
const SentenceBuilderBody: React.FC<{
  exercise: SentenceBuilderExercise;
  selectedTileIds: string[];
  isLocked: boolean;
  onAddTile: (id: string) => void;
  onRemoveTile: (id: string) => void;
  onReset: () => void;
}> = ({ exercise, selectedTileIds, isLocked, onAddTile, onRemoveTile, onReset }) => (
  <div className="space-y-4">
    {/* Target Translation Card */}
    <div className="rounded-2xl bg-honey-50 border-2 border-honey-200 px-4 py-3 text-center">
      <p className="text-[11px] font-bold text-honey-700">Susun Kalimat Mandarin untuk:</p>
      <p className="text-base font-extrabold text-ink-900 mt-0.5">
        “{exercise.targetMeaningId}”
      </p>
    </div>

    {/* Answer Construction Tray */}
    <div className="rounded-3xl bg-white border-2 border-dashed border-cream-400 p-4 min-h-[88px] space-y-2">
      <div className="flex items-center justify-between text-[11px] font-semibold text-ink-500">
        <span>Susunan Jawabanmu</span>
        {selectedTileIds.length > 0 && !isLocked && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-coral-600 font-bold hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ulangi</span>
          </button>
        )}
      </div>

      {selectedTileIds.length === 0 ? (
        <p className="text-xs text-ink-400 py-3 text-center">
          Ketuk blok kata di bawah secara berurutan…
        </p>
      ) : (
        <div className="flex flex-wrap gap-2 pt-1">
          {selectedTileIds.map((tileId) => {
            const tile = exercise.wordBank.find((w) => w.id === tileId);
            if (!tile) return null;
            return (
              <button
                key={tile.id}
                type="button"
                disabled={isLocked}
                onClick={() => onRemoveTile(tile.id)}
                aria-label={`Hapus ${tile.hanzi} dari jawaban`}
                className="min-h-[46px] px-3.5 py-1.5 rounded-2xl bg-bamboo-50 border-2 border-bamboo-400 border-b-4 active:border-b-2 active:translate-y-[2px] flex flex-col items-center justify-center cursor-pointer disabled:cursor-default"
              >
                <MandarinText
                  hanzi={tile.hanzi}
                  pinyin={tile.pinyin}
                  meaningId={tile.meaningId}
                  size="sm"
                  align="center"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>

    {/* Shuffled Word Bank */}
    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
      {exercise.wordBank.map((tile) => {
        const isUsed = selectedTileIds.includes(tile.id);
        return (
          <button
            key={tile.id}
            type="button"
            disabled={isUsed || isLocked}
            onClick={() => onAddTile(tile.id)}
            aria-label={`Pilih blok kata ${tile.hanzi} (${tile.pinyin})`}
            className={`min-h-[48px] min-w-[56px] px-3.5 py-1.5 rounded-2xl border-2 border-b-4 transition-all flex flex-col items-center justify-center ${
              isUsed
                ? 'bg-cream-200 border-cream-300 border-b-2 opacity-35 cursor-default'
                : 'bg-white border-cream-300 hover:bg-cream-50 active:border-b-2 active:translate-y-[2px] cursor-pointer'
            }`}
          >
            <MandarinText
              hanzi={tile.hanzi}
              pinyin={tile.pinyin}
              meaningId={tile.meaningId}
              size="sm"
              align="center"
            />
          </button>
        );
      })}
    </div>
  </div>
);

/* ---------- Sub-component 3: Error Spotting ---------- */
const ErrorSpottingBody: React.FC<{
  exercise: ErrorSpottingExercise;
  selectedSegmentIdx: number | null;
  selectedOptionIdx: number | null;
  isLocked: boolean;
  onSelectSegment: (idx: number) => void;
  onSelectFix: (idx: number) => void;
}> = ({
  exercise,
  selectedSegmentIdx,
  selectedOptionIdx,
  isLocked,
  onSelectSegment,
  onSelectFix,
}) => (
  <div className="space-y-4">
    {/* Interactive Sentence Segments */}
    <div className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-bold text-ink-700">1. Ketuk bagian yang salah:</span>
        <span className="text-ink-500">Arti: “{exercise.targetMeaningId}”</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 py-2">
        {exercise.segments.map((seg, idx) => {
          const isPicked = selectedSegmentIdx === idx;
          const isTrueError = isLocked && idx === exercise.errorSegmentIndex;

          let chipClass = 'bg-cream-50 border-cream-300 text-ink-900 hover:bg-honey-50';
          if (isTrueError) {
            chipClass = 'bg-coral-100 border-coral-500 text-coral-700';
          } else if (isPicked) {
            chipClass = 'bg-coral-50 border-coral-500 text-coral-700 ring-2 ring-coral-400/40';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={isLocked}
              onClick={() => onSelectSegment(idx)}
              aria-pressed={isPicked}
              aria-label={`Bagian kalimat: ${seg.hanzi} (${seg.pinyin})`}
              className={`min-h-[52px] min-w-[46px] px-3 py-1.5 rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer disabled:cursor-default ${chipClass}`}
            >
              <MandarinText
                hanzi={seg.hanzi}
                pinyin={seg.pinyin}
                size="md"
                align="center"
              />
            </button>
          );
        })}
      </div>
    </div>

    {/* Step 2: Correction Choices */}
    {selectedSegmentIdx !== null && (
      <div className="space-y-2">
        <p className="text-xs font-bold text-ink-700 px-1">
          2. Pilih perbaikan untuk{' '}
          <span className="font-hanzi text-coral-600">
            “{exercise.segments[selectedSegmentIdx]?.hanzi}”
          </span>
          :
        </p>

        {exercise.correctionOptions.map((opt, idx) => {
          const isSelected = selectedOptionIdx === idx;
          const isCorrectReveal = isLocked && idx === exercise.correctOptionIndex;

          let optClass = 'bg-white border-cream-300 text-ink-900 hover:bg-cream-50';
          if (isCorrectReveal) {
            optClass = 'bg-bamboo-50 border-bamboo-500 text-bamboo-700';
          } else if (isSelected) {
            optClass = 'bg-bamboo-50/70 border-bamboo-500 text-ink-900';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={isLocked}
              onClick={() => onSelectFix(idx)}
              aria-pressed={isSelected}
              className={`w-full min-h-[50px] rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-all cursor-pointer disabled:cursor-default ${optClass}`}
            >
              <span className="text-xs sm:text-sm font-bold leading-snug">{opt.label}</span>
              <span className="font-hanzi text-sm font-extrabold text-bamboo-700 shrink-0">
                {opt.hanziDisplay}
              </span>
            </button>
          );
        })}
      </div>
    )}
  </div>
);

/* ---------- Sub-component 4: Hanzi Stroke Practice ---------- */
const HanziStrokePracticeBody: React.FC<{
  exercise: HanziStrokePracticeExercise;
  isLocked: boolean;
  isSpeaking: boolean;
  onPlayAudio: () => void;
  onMoodChange: (mood: PandaMood) => void;
  onPracticeComplete: (result: StrokePracticeResult) => void;
}> = ({
  exercise,
  isLocked,
  isSpeaking,
  onPlayAudio,
  onMoodChange,
  onPracticeComplete,
}) => (
  <div className="space-y-3">
    {/* Target Character Card + Audio */}
    <div className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-cream-200">
        <div className="min-w-0">
          <p className="text-xs font-bold text-bamboo-700">
            {exercise.pinyin} · {exercise.strokes} Goresan
          </p>
          <p className="text-sm font-extrabold text-ink-900 truncate mt-0.5">
            Arti: “{exercise.meaningId}”
          </p>
          <p className="text-[11px] font-medium text-ink-500 mt-0.5 truncate">
            Radikal: {exercise.radical}
          </p>
        </div>

        <button
          type="button"
          onClick={onPlayAudio}
          aria-label={`Dengarkan pengucapan ${exercise.character}`}
          className="w-11 h-11 rounded-2xl bg-bamboo-50 border-2 border-bamboo-300 flex items-center justify-center text-bamboo-600 shrink-0 cursor-pointer hover:bg-bamboo-100"
        >
          <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
        </button>
      </div>

      {/* Interactive HanziWriter Canvas (Demo + Practice Modes) */}
      <StrokeOrderCanvas
        character={exercise.character}
        initialMode="practice"
        size={220}
        expectedStrokes={exercise.strokes}
        locked={isLocked}
        compact
        onMoodChange={onMoodChange}
        onPracticeComplete={onPracticeComplete}
      />

      {/* Mnemonic Helper */}
      <div className="rounded-2xl bg-honey-50 border border-honey-200 px-3.5 py-2.5 text-xs text-ink-700 leading-relaxed">
        <span className="font-extrabold text-honey-700">Tips Mnemonic: </span>
        {exercise.mnemonic}
      </div>
    </div>
  </div>
);
