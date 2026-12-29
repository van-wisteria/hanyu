import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  CheckCircle2,
  Heart,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import { useLearningContext } from '../../context/LearningContext';
import { useUserData } from '../../context/UserDataContext';
import { QuizAttemptOutcome } from '../../types/app';
import { CheckpointAssessmentData } from '../../types/curriculum';
import { playMandarinAudio, stopAllAudio } from '../../utils/audioPlayer';
import { computeSkillDomainScores } from '../../utils/lessonHelpers';
import { PandaMascot } from '../mascot/PandaMascot';
import { TactileButton } from '../ui/TactileButton';
import { QuizStage } from './QuizStage';

interface CheckpointPlayerProps {
  checkpoint: CheckpointAssessmentData;
  onClose: () => void;
}

type CheckpointPhase = 'quiz' | 'roleplay' | 'result';

const CHECKPOINT_STAGE_LABELS: Record<CheckpointPhase, string> = {
  quiz: 'Pos Evaluasi · Ulasan Kumulatif',
  roleplay: 'Pos Evaluasi · Misi Roleplay Can-Do',
  result: 'Hasil Pos Evaluasi',
};

export const CheckpointPlayer: React.FC<CheckpointPlayerProps> = ({
  checkpoint,
  onClose,
}) => {
  const { profile, awardXp, loseHeart, refillHearts, completeUnit } = useUserData();
  const { setActiveStageLabel, recordExerciseAttempt, openLaoshiChat } =
    useLearningContext();

  const [phase, setPhase] = useState<CheckpointPhase>('quiz');
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizOutcomes, setQuizOutcomes] = useState<QuizAttemptOutcome[]>([]);
  const [checkedCriteria, setCheckedCriteria] = useState<Record<number, boolean>>({});
  const [confirmExit, setConfirmExit] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveStageLabel(CHECKPOINT_STAGE_LABELS[phase]);
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = 0;
    }
  }, [phase, setActiveStageLabel]);

  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  const totalSteps = checkpoint.exercises.length + 1;
  const completedSteps = useMemo(() => {
    if (phase === 'quiz') return quizIdx;
    if (phase === 'roleplay') return checkpoint.exercises.length;
    return totalSteps;
  }, [phase, quizIdx, checkpoint.exercises.length, totalSteps]);

  const progressPercent = Math.min(
    100,
    Math.max(4, Math.round((completedSteps / Math.max(1, totalSteps)) * 100))
  );

  const accuracySummary = useMemo(() => {
    const total = checkpoint.exercises.length;
    const correct = quizOutcomes.filter((o) => o.isCorrect).length;
    const accuracyPercent = total > 0 ? Math.round((correct / total) * 100) : 0;
    const passed = accuracyPercent >= checkpoint.passAccuracyPercent;
    const skillScores = computeSkillDomainScores(quizOutcomes);
    return { total, correct, accuracyPercent, passed, skillScores };
  }, [checkpoint.exercises.length, checkpoint.passAccuracyPercent, quizOutcomes]);

  const mission = checkpoint.roleplayMission;
  const allCriteriaChecked =
    mission.canDoPassCriteria.length > 0 &&
    mission.canDoPassCriteria.every((_, idx) => checkedCriteria[idx]);

  const handleRequestClose = () => {
    if (phase === 'result') {
      stopAllAudio();
      onClose();
      return;
    }
    setConfirmExit(true);
  };

  const handleAnswerEvaluated = (outcome: QuizAttemptOutcome) => {
    if (outcome.isCorrect) {
      awardXp(outcome.xpEarned);
    } else {
      loseHeart();
    }
    recordExerciseAttempt({
      exerciseId: outcome.exerciseId,
      exerciseType: outcome.exerciseType ?? 'audio_choice',
      prompt: outcome.prompt ?? '',
      userAnswer: outcome.userAnswer ?? '',
      correctAnswer: outcome.correctAnswer ?? '',
      isCorrect: outcome.isCorrect,
      explanation: outcome.explanation ?? '',
    });
  };

  const handleFinishQuiz = (outcomes: QuizAttemptOutcome[]) => {
    setQuizOutcomes(outcomes);
    stopAllAudio();
    setPhase('roleplay');
  };

  const passBonusXp = checkpoint.isLevelFinalExam ? 100 : 60;

  const handleFinalizeCheckpoint = () => {
    const { accuracyPercent, passed, skillScores } = accuracySummary;
    const bonusXp = passed ? passBonusXp : 15;
    // Zero new vocabulary enrolled for checkpoints (pure cumulative evaluation)
    completeUnit(checkpoint.checkpointId, bonusXp, [], {
      accuracyPercent,
      hsk3Band: checkpoint.hsk3Band,
      skillScores,
    });
    stopAllAudio();
    setPhase('result');
  };

  const handleRetry = () => {
    stopAllAudio();
    setQuizOutcomes([]);
    setQuizIdx(0);
    setCheckedCriteria({});
    setRetryKey((k) => k + 1);
    setPhase('quiz');
  };

  const toggleCriterion = (idx: number) => {
    setCheckedCriteria((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div
      ref={scrollContainerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Pos Evaluasi: ${checkpoint.title}`}
      className="fixed inset-0 z-50 bg-cream-50 lg:bg-cream-200 flex justify-center overflow-y-auto overflow-x-hidden"
    >
      <div className="relative w-full max-w-4xl min-h-dvh h-max bg-cream-50 flex flex-col lg:border-x-2 lg:border-cream-300 lg:shadow-[0_12px_48px_rgba(31,43,36,0.08)] overflow-x-clip">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-cream-50/95 backdrop-blur-md border-b border-cream-300 px-4 sm:px-6 py-2.5 space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Tutup pos evaluasi"
              className="w-10 h-10 rounded-2xl bg-white border-2 border-cream-300 flex items-center justify-center text-ink-700 hover:bg-cream-100 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex-1 space-y-1 min-w-0">
              <div className="flex items-center justify-between text-[11px] font-bold text-honey-700">
                <span className="truncate">
                  {checkpoint.isLevelFinalExam
                    ? `Ujian Akhir ${checkpoint.cefrLevel}`
                    : `Pos Evaluasi · ${checkpoint.cefrLevel}`}
                </span>
                <span className="tabular-nums">{progressPercent}%</span>
              </div>
              <div
                className="w-full h-3 rounded-full bg-cream-200 overflow-hidden"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <motion.div
                  className="h-full rounded-full bg-honey-500"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>

            <div
              aria-label={`Sisa Hearts: ${profile.hearts}`}
              className="min-h-[40px] px-2.5 rounded-2xl bg-coral-50 border border-coral-200 flex items-center gap-1 font-display font-extrabold text-sm text-coral-600 tabular-nums shrink-0"
            >
              <Heart className="w-4 h-4 text-coral-500 fill-coral-500" />
              <span>{profile.hearts}</span>
            </div>
          </div>

          {phase !== 'result' && (
            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
              <div
                className={`py-1 px-2 rounded-xl text-center border ${
                  phase === 'quiz'
                    ? 'bg-honey-500 border-honey-600 text-ink-900'
                    : 'bg-bamboo-50 border-bamboo-300 text-bamboo-700'
                }`}
              >
                1. Tes Kumulatif ({checkpoint.exercises.length} soal)
              </div>
              <div
                className={`py-1 px-2 rounded-xl text-center border ${
                  phase === 'roleplay'
                    ? 'bg-honey-500 border-honey-600 text-ink-900'
                    : 'bg-white border-cream-300 text-ink-500'
                }`}
              >
                2. Misi Roleplay Can-Do
              </div>
            </div>
          )}
        </header>

        {/* Body */}
        <div className="flex-1 flex flex-col px-4 pt-4">
          {phase === 'quiz' && (
            <QuizStage
              key={retryKey}
              exercises={checkpoint.exercises}
              hearts={profile.hearts}
              onQuestionIndexChange={setQuizIdx}
              onAnswerEvaluated={handleAnswerEvaluated}
              onRefillHearts={refillHearts}
              onCompleteAll={handleFinishQuiz}
            />
          )}

          {phase === 'roleplay' && (
            <div className="flex-1 flex flex-col justify-between gap-4 pb-24">
              <div className="space-y-4">
                <div className="rounded-3xl bg-honey-50/90 border-2 border-honey-300 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-extrabold text-honey-700 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Misi Roleplay Evaluasi · Minimal {mission.targetTurns} Giliran
                        </span>
                      </p>
                      <h1 className="text-base font-extrabold text-ink-900 mt-0.5 leading-snug">
                        {mission.title}
                      </h1>
                    </div>
                    <span className="text-[11px] font-bold text-ink-600 bg-white border border-honey-200 px-2 py-0.5 rounded-lg shrink-0">
                      {accuracySummary.accuracyPercent}% tes
                    </span>
                  </div>

                  <p className="text-xs text-ink-700 leading-relaxed">
                    {mission.communicativeGoal}
                  </p>

                  {/* Starter Prompt */}
                  <div className="rounded-2xl bg-white border border-honey-200 p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-ink-500">
                        Pembuka dari {mission.laoshiRole}:
                      </p>
                      <p className="font-hanzi text-base font-bold text-ink-900 mt-0.5">
                        {mission.starterPrompt.hanzi}
                      </p>
                      <p className="text-[11px] font-semibold text-bamboo-700">
                        {mission.starterPrompt.pinyin}
                      </p>
                      <p className="text-[11px] text-ink-600">
                        “{mission.starterPrompt.meaningId}”
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void playMandarinAudio(mission.starterPrompt.hanzi, undefined, {
                          rate: 0.94,
                        })
                      }
                      aria-label="Putar kalimat pembuka roleplay evaluasi"
                      className="w-10 h-10 rounded-xl bg-honey-100 border border-honey-300 flex items-center justify-center text-honey-700 shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Suggested Openers */}
                  {mission.suggestedOpeners.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-ink-700">
                        Contoh Balasan Pembuka (ketuk untuk mendengar):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {mission.suggestedOpeners.map((opener) => (
                          <button
                            key={opener}
                            type="button"
                            onClick={() =>
                              void playMandarinAudio(opener, undefined, { rate: 0.9 })
                            }
                            className="rounded-xl bg-white border border-cream-300 hover:border-bamboo-400 px-2.5 py-1.5 font-hanzi text-xs font-bold text-ink-900 cursor-pointer"
                          >
                            {opener}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Launch Chat with Bao Laoshi */}
                  <button
                    type="button"
                    onClick={openLaoshiChat}
                    className="w-full min-h-[44px] rounded-2xl bg-white border-2 border-bamboo-400 hover:bg-bamboo-50 px-3.5 py-2 flex items-center justify-center gap-2 text-xs font-extrabold text-bamboo-700 transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Mulai Roleplay Evaluasi dengan Bao Laoshi</span>
                  </button>
                </div>

                {/* Self-check Can-Do Rubric */}
                <section
                  aria-label="Daftar periksa kriteria lulus Can-Do"
                  className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-2.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-ink-900">
                      Ceklis Kriteria Lulus Can-Do
                    </h2>
                    <span className="text-[11px] font-semibold text-ink-500">
                      Tandai setelah mencoba
                    </span>
                  </div>
                  <div className="space-y-2">
                    {mission.canDoPassCriteria.map((criterion, idx) => {
                      const isChecked = Boolean(checkedCriteria[idx]);
                      return (
                        <button
                          key={criterion}
                          type="button"
                          onClick={() => toggleCriterion(idx)}
                          aria-pressed={isChecked}
                          className={`w-full rounded-2xl border-2 px-3 py-2.5 flex items-start gap-2.5 text-left text-xs transition-colors cursor-pointer ${
                            isChecked
                              ? 'bg-bamboo-50 border-bamboo-400 text-bamboo-800'
                              : 'bg-cream-50 border-cream-200 text-ink-700 hover:border-cream-300'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isChecked ? 'text-bamboo-600' : 'text-ink-300'
                            }`}
                          />
                          <span className="leading-relaxed font-medium">{criterion}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              <TactileButton
                variant="bamboo"
                size="lg"
                fullWidth
                onClick={handleFinalizeCheckpoint}
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {allCriteriaChecked
                    ? 'Selesaikan Evaluasi & Lihat Hasil'
                    : 'Lihat Hasil Pos Evaluasi'}
                </span>
              </TactileButton>
            </div>
          )}

          {phase === 'result' && (
            <div className="flex-1 flex flex-col justify-between gap-5 pb-10">
              <div className="rounded-3xl bg-white border-2 border-cream-300 p-5 text-center space-y-4">
                <div className="mx-auto w-fit">
                  <PandaMascot
                    mood={accuracySummary.passed ? 'happy' : 'thinking'}
                    size="md"
                    interactive={false}
                    showSpeechBubble={false}
                  />
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-honey-700 inline-flex items-center gap-1">
                    <Award className="w-4 h-4" />
                    <span>
                      {accuracySummary.passed
                        ? 'Pos Evaluasi Lulus!'
                        : 'Hampir Sampai — Yuk Ulangi!'}
                    </span>
                  </p>
                  <h1 className="text-xl font-extrabold text-ink-900">
                    {checkpoint.title}
                  </h1>
                  <p className="text-xs text-ink-600 leading-relaxed">
                    {accuracySummary.passed
                      ? checkpoint.isLevelFinalExam
                        ? `Selamat! Seluruh fondasi ${checkpoint.cefrLevel} telah tuntas dan kamu siap naik ke HSK 3.0 Level 1!`
                        : 'Mantap! Telinga dan pemahaman kontras bunyi blok ini sudah memenuhi standar Can-Do.'
                      : `Target lulus adalah ${checkpoint.passAccuracyPercent}%. Kamu sudah selangkah lebih dekat—coba ulangi sekali lagi!`}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-cream-50 border border-cream-200 p-2.5">
                    <p className="text-[10px] font-bold text-ink-500">Akurasi</p>
                    <p className="text-lg font-extrabold text-ink-900 tabular-nums">
                      {accuracySummary.accuracyPercent}%
                    </p>
                  </div>
                  <div className="rounded-2xl bg-bamboo-50 border border-bamboo-200 p-2.5">
                    <p className="text-[10px] font-bold text-bamboo-700">Benar</p>
                    <p className="text-lg font-extrabold text-bamboo-700 tabular-nums">
                      {accuracySummary.correct}/{accuracySummary.total}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-honey-50 border border-honey-200 p-2.5">
                    <p className="text-[10px] font-bold text-honey-700">Bonus XP</p>
                    <p className="text-lg font-extrabold text-honey-700 tabular-nums">
                      +{accuracySummary.passed ? passBonusXp : 15}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-cream-50 border border-cream-200 p-3 text-left space-y-1.5">
                  <p className="text-[11px] font-extrabold text-ink-800">
                    Ringkasan Skor Keterampilan (50 / 30 / 20)
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold tabular-nums">
                    <div>
                      <span className="block text-[10px] text-ink-500">Bicara/Dengar</span>
                      <span className="text-bamboo-700">
                        {Math.round(accuracySummary.skillScores.listenSpeak * 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-500">Hanzi</span>
                      <span className="text-ink-800">
                        {Math.round(accuracySummary.skillScores.hanzi * 100)}%
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-ink-500">Tata Bahasa</span>
                      <span className="text-honey-700">
                        {Math.round(accuracySummary.skillScores.grammar * 100)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {!accuracySummary.passed && (
                  <TactileButton
                    variant="honey"
                    size="lg"
                    fullWidth
                    onClick={handleRetry}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Ulangi Pos Evaluasi</span>
                  </TactileButton>
                )}
                <TactileButton
                  variant="bamboo"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    stopAllAudio();
                    onClose();
                  }}
                >
                  Kembali ke Jalur Belajar
                </TactileButton>
              </div>
            </div>
          )}
        </div>

        {/* Exit Confirmation Sheet */}
        {confirmExit && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Konfirmasi keluar evaluasi"
            className="fixed inset-0 z-60 bg-ink-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
          >
            <div className="w-full max-w-[390px] rounded-3xl bg-white border-2 border-cream-300 p-5 space-y-4 shadow-xl">
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-ink-900">
                  Keluar dari pos evaluasi?
                </h3>
                <p className="text-xs text-ink-500 leading-relaxed">
                  XP yang sudah didapat tetap tersimpan, tetapi hasil evaluasi ini akan diulang dari soal pertama.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <TactileButton
                  variant="bamboo"
                  size="md"
                  fullWidth
                  onClick={() => setConfirmExit(false)}
                >
                  Lanjut Evaluasi
                </TactileButton>
                <TactileButton
                  variant="coral"
                  size="md"
                  fullWidth
                  onClick={() => {
                    stopAllAudio();
                    onClose();
                  }}
                >
                  Keluar
                </TactileButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
