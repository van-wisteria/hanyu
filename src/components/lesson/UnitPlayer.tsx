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
import { UnitDataV2 } from '../../types/curriculum';
import { stopAllAudio } from '../../utils/audioPlayer';
import {
  computeSkillDomainScores,
  computeUnitSummary,
} from '../../utils/lessonHelpers';
import { qualityFromQuizResult } from '../../utils/srsEngine';
import { TactileButton } from '../ui/TactileButton';
import { LexicalWarmupStage } from './LexicalWarmupStage';
import { QuizStage } from './QuizStage';
import { TeacherTalkView } from './TeacherTalkView';
import { UnitCelebration } from './UnitCelebration';
import { VideoImmersionPlayer } from './VideoImmersionPlayer';

interface UnitPlayerProps {
  unit: UnitData | UnitDataV2;
  onClose: () => void;
  onGoToReview: () => void;
}

type LessonPhase =
  | 'vocab_a'
  | 'vocab_b'
  | 'teacher_talk'
  | 'quiz'
  | 'video_immersion'
  | 'celebration';

const PHASE_STAGE_LABELS: Record<LessonPhase, string> = {
  vocab_a: 'Sesi 1 · Kosakata A',
  vocab_b: 'Sesi 2 · Kosakata B',
  teacher_talk: 'Sesi 3 · Teacher Talk',
  quiz: 'Sesi 4 · Latihan Terpadu',
  video_immersion: 'Sesi 5 · Immersion & Roleplay',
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
    markUnitSessionDone,
    recordSrsReview,
  } = useUserData();
  const unitV2 = 'sessions' in unit ? unit : null;
  const {
    setActiveUnitContext,
    setActiveStageLabel,
    recordExerciseAttempt,
  } = useLearningContext();

  const [phase, setPhase] = useState<LessonPhase>('vocab_a');
  const [warmupIdx, setWarmupIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizOutcomes, setQuizOutcomes] = useState<QuizAttemptOutcome[]>([]);
  const [confirmExit, setConfirmExit] = useState(false);
  const [summary, setSummary] = useState<UnitCompletionSummary | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);

  const midpoint = Math.ceil(unit.vocabulary.length / 2);
  const vocabA = useMemo(() => unit.vocabulary.slice(0, midpoint), [unit.vocabulary, midpoint]);
  const vocabB = useMemo(() => unit.vocabulary.slice(midpoint), [unit.vocabulary, midpoint]);

  // Keep global LearningContext synchronized with active unit & stage
  useEffect(() => {
    setActiveUnitContext(unit, PHASE_STAGE_LABELS.vocab_a);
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
    { id: 'vocab_a', shortLabel: '1. Kosakata A' },
    { id: 'vocab_b', shortLabel: '2. Kosakata B' },
    { id: 'teacher_talk', shortLabel: '3. Teacher Talk' },
    { id: 'quiz', shortLabel: '4. Latihan' },
    { id: 'video_immersion', shortLabel: '5. Immersion & Roleplay' },
  ];

  const totalSteps = unit.vocabulary.length + 1 + unit.exercises.length + 1;
  const completedSteps = useMemo(() => {
    if (phase === 'vocab_a') return warmupIdx;
    if (phase === 'vocab_b') return vocabA.length + warmupIdx;
    if (phase === 'teacher_talk') return unit.vocabulary.length;
    if (phase === 'quiz') return unit.vocabulary.length + 1 + quizIdx;
    if (phase === 'video_immersion') {
      return unit.vocabulary.length + 1 + unit.exercises.length;
    }
    return totalSteps;
  }, [phase, warmupIdx, quizIdx, vocabA.length, unit.vocabulary.length, unit.exercises.length, totalSteps]);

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
    if (unitV2) {
      markUnitSessionDone(unit.unitId, unitV2.hsk3Band, 's4');
    }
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
    if (unitV2) {
      markUnitSessionDone(unit.unitId, unitV2.hsk3Band, 's5');
    }
    completeUnit(unit.unitId, bonusToCredit, unit.vocabulary, {
      accuracyPercent: computed.accuracyPercent,
      hsk3Band: unitV2?.hsk3Band,
      skillScores: unitV2 ? computeSkillDomainScores(quizOutcomes) : undefined,
    });
    setSummary(computed);
    setPhase('celebration');
  };

  return (
    <div
      ref={scrollContainerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Pelajaran ${unit.unitCode}: ${unit.title}`}
      className="fixed inset-0 z-50 bg-cream-50 lg:bg-cream-200 flex justify-center overflow-y-auto overflow-x-hidden"
    >
      <div className="relative w-full max-w-5xl min-h-dvh h-max bg-cream-50 flex flex-col lg:border-x-2 lg:border-cream-300 lg:shadow-[0_12px_48px_rgba(31,43,36,0.08)] overflow-x-clip">
        {/* Full-Screen Lesson Top Bar */}
        <header className="sticky top-0 z-30 bg-cream-50/95 backdrop-blur-md border-b border-cream-300 px-4 sm:px-6 py-2.5 space-y-2">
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

          {/* Interactive 5-Session Navigation Strip */}
          {phase !== 'celebration' && (
            <nav
              aria-label="Navigasi 5 sesi pelajaran"
              className="flex md:grid md:grid-cols-5 gap-1.5 pt-0.5 overflow-x-auto pb-0.5"
            >
              {STAGE_NAV_ITEMS.map((item) => {
                const isCurrent = phase === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleJumpToPhase(item.id)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 md:truncate transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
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
        <div className="flex-1 flex flex-col px-4 sm:px-6 pt-5 pb-6">
          {phase === 'vocab_a' && (
            <LexicalWarmupStage
              vocabulary={vocabA}
              sessionLabel="Sesi 1 · Kosakata A"
              sessionTitle={unitV2?.sessions[0]?.title ?? 'Kenali Bentuk & Nada'}
              nextButtonLabel="Lanjut ke Kosakata B"
              onCardStepChange={(idx) => setWarmupIdx(idx)}
              onCompleteStage={() => {
                if (unitV2) {
                  markUnitSessionDone(unit.unitId, unitV2.hsk3Band, 's1');
                }
                setWarmupIdx(0);
                stopAllAudio();
                setPhase(vocabB.length > 0 ? 'vocab_b' : 'teacher_talk');
              }}
            />
          )}

          {phase === 'vocab_b' && (
            <LexicalWarmupStage
              vocabulary={vocabB.length > 0 ? vocabB : vocabA}
              sessionLabel="Sesi 2 · Kosakata B"
              sessionTitle={unitV2?.sessions[1]?.title ?? 'Lanjutan Kosakata & Radikal'}
              nextButtonLabel="Lanjut ke Teacher Talk"
              onCardStepChange={(idx) => setWarmupIdx(idx)}
              onCompleteStage={() => {
                if (unitV2) {
                  markUnitSessionDone(unit.unitId, unitV2.hsk3Band, 's2');
                }
                stopAllAudio();
                setPhase('teacher_talk');
              }}
            />
          )}

          {phase === 'teacher_talk' && (
            <TeacherTalkView
              data={unit.teacherTalk}
              onCompleteStage={() => {
                if (unitV2) {
                  markUnitSessionDone(unit.unitId, unitV2.hsk3Band, 's3');
                }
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
