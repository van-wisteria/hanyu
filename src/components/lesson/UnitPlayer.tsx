import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, X } from 'lucide-react';
import { useLearningContext } from '../../context/LearningContext';
import { useUserData } from '../../context/UserDataContext';
import {
  QuizAttemptOutcome,
  UnitCompletionSummary,
  UnitData,
} from '../../types/app';
import { stopAllAudio } from '../../utils/audioPlayer';
import { computeUnitSummary } from '../../utils/lessonHelpers';
import { qualityFromQuizResult } from '../../utils/srsEngine';
import { TactileButton } from '../ui/TactileButton';
import { LexicalWarmupStage } from './LexicalWarmupStage';
import { QuizStage } from './QuizStage';
import { TeacherTalkView } from './TeacherTalkView';
import { UnitCelebration } from './UnitCelebration';
import { VideoImmersionPlayer } from './VideoImmersionPlayer';

interface UnitPlayerProps {
  unit: UnitData;
  onClose: () => void;
  onGoToReview: () => void;
}

type LessonPhase =
  | 'warmup'
  | 'teacher_talk'
  | 'quiz'
  | 'video_immersion'
  | 'celebration';

const PHASE_STAGE_LABELS: Record<LessonPhase, string> = {
  warmup: 'Tahap 1 · Kosakata & Radikal',
  teacher_talk: 'Tahap 2 · Teacher Talk',
  quiz: 'Tahap 3 & 4 · Kuis Interaktif',
  video_immersion: 'Tahap 5 · Video Immersion (Boss Level)',
  celebration: 'Selebrasi Lulus Unit',
};

export const UnitPlayer: React.FC<UnitPlayerProps> = ({
  unit,
  onClose,
  onGoToReview,
}) => {
  const {
    profile,
    awardXp,
    loseHeart,
    refillHearts,
    completeUnit,
    recordSrsReview,
  } = useUserData();
  const {
    setActiveUnitContext,
    setActiveStageLabel,
    recordExerciseAttempt,
  } = useLearningContext();

  const [phase, setPhase] = useState<LessonPhase>('warmup');
  const [warmupIdx, setWarmupIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizOutcomes, setQuizOutcomes] = useState<QuizAttemptOutcome[]>([]);
  const [confirmExit, setConfirmExit] = useState(false);
  const [summary, setSummary] = useState<UnitCompletionSummary | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);

  // Keep global LearningContext synchronized with active unit & stage
  useEffect(() => {
    setActiveUnitContext(unit, PHASE_STAGE_LABELS.warmup);
    return () => {
      setActiveUnitContext(null);
    };
  }, [unit, setActiveUnitContext]);

  useEffect(() => {
    setActiveStageLabel(PHASE_STAGE_LABELS[phase]);
    const el = scrollContainerRef.current;
    if (el) {
      try {
        if (typeof el.scrollTo === 'function') {
          el.scrollTo({ top: 0, behavior: 'auto' });
        } else {
          el.scrollTop = 0;
        }
      } catch {
        el.scrollTop = 0;
      }
    }
  }, [phase, setActiveStageLabel]);

  const handleJumpToPhase = (nextPhase: Exclude<LessonPhase, 'celebration'>) => {
    if (nextPhase === phase) return;
    stopAllAudio();
    setPhase(nextPhase);
  };

  const STAGE_NAV_ITEMS: {
    id: Exclude<LessonPhase, 'celebration'>;
    shortLabel: string;
  }[] = [
    { id: 'warmup', shortLabel: '1. Kartu' },
    { id: 'teacher_talk', shortLabel: '2. Teacher Talk' },
    { id: 'quiz', shortLabel: '3. Kuis' },
    { id: 'video_immersion', shortLabel: '4. Immersion' },
  ];

  const totalSteps = unit.vocabulary.length + 1 + unit.exercises.length + 1;
  const completedSteps = useMemo(() => {
    if (phase === 'warmup') return warmupIdx;
    if (phase === 'teacher_talk') return unit.vocabulary.length;
    if (phase === 'quiz') return unit.vocabulary.length + 1 + quizIdx;
    if (phase === 'video_immersion') {
      return unit.vocabulary.length + 1 + unit.exercises.length;
    }
    return totalSteps;
  }, [phase, warmupIdx, quizIdx, unit.vocabulary.length, unit.exercises.length, totalSteps]);

  const progressPercent = Math.min(
    100,
    Math.max(4, Math.round((completedSteps / Math.max(1, totalSteps)) * 100))
  );

  const handleRequestClose = () => {
    if (phase === 'celebration') {
      stopAllAudio();
      onClose();
      return;
    }
    setConfirmExit(true);
  };

  const handleConfirmExit = () => {
    stopAllAudio();
    onClose();
  };

  const handleQuizAnswerEvaluated = (outcome: QuizAttemptOutcome) => {
    if (outcome.isCorrect) {
      awardXp(outcome.xpEarned);
    } else {
      loseHeart();
    }

    // Record detailed exercise attempt in global LearningContext for Laoshi AI
    recordExerciseAttempt({
      exerciseId: outcome.exerciseId,
      exerciseType: outcome.exerciseType ?? 'audio_choice',
      prompt: outcome.prompt ?? '',
      userAnswer: outcome.userAnswer ?? '',
      correctAnswer: outcome.correctAnswer ?? '',
      isCorrect: outcome.isCorrect,
      explanation: outcome.explanation ?? '',
    });

    // Update SM-2 SRS schedule whenever user answers a vocab-linked exercise
    if (outcome.vocabId) {
      const vocab = unit.vocabulary.find((v) => v.id === outcome.vocabId);
      if (vocab) {
        recordSrsReview(vocab, unit.unitId, qualityFromQuizResult(outcome.isCorrect));
      }
    }
  };

  const handleFinishQuiz = (outcomes: QuizAttemptOutcome[]) => {
    setQuizOutcomes(outcomes);
    stopAllAudio();
    setPhase('video_immersion');
  };

  const handleCompleteVideoImmersion = () => {
    const computed = computeUnitSummary(
      quizOutcomes,
      unit.baseXpReward + 15, // +15 XP Boss Level Video Immersion bonus
      unit.vocabulary.length
    );
    const quizXpAlreadyAwarded = quizOutcomes.reduce((acc, o) => acc + o.xpEarned, 0);
    const bonusToCredit = Math.max(0, computed.totalXpEarned - quizXpAlreadyAwarded);
    completeUnit(unit.unitId, bonusToCredit, unit.vocabulary);
    setSummary(computed);
    setPhase('celebration');
  };

  return (
    <div
      ref={scrollContainerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Pelajaran ${unit.unitCode}: ${unit.title}`}
      className="fixed inset-0 z-50 bg-cream-50 sm:bg-cream-200 flex justify-center overflow-y-auto overflow-x-hidden"
    >
      <div className="relative w-full max-w-[430px] min-h-full h-max bg-cream-50 flex flex-col sm:border-x-2 sm:border-cream-300 overflow-x-clip">
        {/* Full-Screen Lesson Top Bar */}
        <header className="sticky top-0 z-30 bg-cream-50 border-b border-cream-300 px-4 py-2.5 space-y-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRequestClose}
              aria-label="Tutup sesi pelajaran"
              className="w-10 h-10 rounded-2xl bg-white border-2 border-cream-300 flex items-center justify-center text-ink-700 hover:bg-cream-100 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Animated Progress Track */}
            <div className="flex-1 space-y-1 min-w-0">
              <div className="flex items-center justify-between text-[11px] font-bold text-ink-500">
                <span className="truncate">{unit.unitCode}</span>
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
                  className="h-full rounded-full bg-bamboo-500"
                  initial={false}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>

            {/* Hearts Counter */}
            <div
              aria-label={`Sisa Hearts: ${profile.hearts}`}
              className="min-h-[40px] px-2.5 rounded-2xl bg-coral-50 border border-coral-200 flex items-center gap-1 font-display font-extrabold text-sm text-coral-600 tabular-nums shrink-0"
            >
              <Heart className="w-4 h-4 text-coral-500 fill-coral-500" />
              <span>{profile.hearts}</span>
            </div>
          </div>

          {/* Interactive 4-Stage Navigation Strip */}
          {phase !== 'celebration' && (
            <nav
              aria-label="Tahap pelajaran"
              className="grid grid-cols-4 gap-1 pt-0.5"
            >
              {STAGE_NAV_ITEMS.map((item) => {
                const isCurrent = phase === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleJumpToPhase(item.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`min-h-[30px] px-1.5 py-1 rounded-xl text-[11px] font-bold truncate transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
                      isCurrent
                        ? 'bg-bamboo-500 text-white border border-bamboo-600'
                        : 'bg-white text-ink-600 border border-cream-300 hover:bg-cream-100'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </nav>
          )}
        </header>

        {/* Stage Viewport */}
        <div className="flex-1 flex flex-col px-4 pt-4">
          {phase === 'warmup' && (
            <LexicalWarmupStage
              vocabulary={unit.vocabulary}
              onCardStepChange={setWarmupIdx}
              onCompleteStage={() => {
                stopAllAudio();
                setPhase('teacher_talk');
              }}
            />
          )}

          {phase === 'teacher_talk' && (
            <TeacherTalkView
              data={unit.teacherTalk}
              onCompleteStage={() => {
                stopAllAudio();
                setPhase('quiz');
              }}
            />
          )}

          {phase === 'quiz' && (
            <QuizStage
              exercises={unit.exercises}
              hearts={profile.hearts}
              onQuestionIndexChange={setQuizIdx}
              onAnswerEvaluated={handleQuizAnswerEvaluated}
              onRefillHearts={refillHearts}
              onCompleteAll={handleFinishQuiz}
            />
          )}

          {phase === 'video_immersion' && (
            <VideoImmersionPlayer
              data={unit.videoImmersion}
              unitCode={unit.unitCode}
              onCompleteStage={handleCompleteVideoImmersion}
            />
          )}

          {phase === 'celebration' && summary && (
            <UnitCelebration
              unitCode={unit.unitCode}
              unitTitle={unit.title}
              summary={summary}
              onContinuePath={() => {
                stopAllAudio();
                onClose();
              }}
              onOpenReview={() => {
                stopAllAudio();
                onGoToReview();
              }}
            />
          )}
        </div>

        {/* Exit Confirmation Sheet */}
        {confirmExit && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label="Konfirmasi keluar pelajaran"
            className="fixed inset-0 z-60 bg-ink-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4"
          >
            <div className="w-full max-w-[390px] rounded-3xl bg-white border-2 border-cream-300 p-5 space-y-4 shadow-xl">
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-ink-900">
                  Keluar dari pelajaran?
                </h3>
                <p className="text-xs text-ink-500 leading-relaxed">
                  XP yang sudah kamu raih tetap tersimpan, tetapi progres langkah unit ini akan dimulai dari awal.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <TactileButton
                  variant="bamboo"
                  size="md"
                  fullWidth
                  onClick={() => setConfirmExit(false)}
                >
                  Lanjut Belajar
                </TactileButton>
                <TactileButton
                  variant="coral"
                  size="md"
                  fullWidth
                  onClick={handleConfirmExit}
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
