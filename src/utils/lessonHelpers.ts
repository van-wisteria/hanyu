import {
  ErrorSpottingExercise,
  QuizAttemptOutcome,
  UnitCompletionSummary,
} from '../types/app';

export function checkAudioChoice(selectedIndex: number, correctIndex: number): boolean {
  return selectedIndex === correctIndex;
}

export function checkSentenceOrder(
  selectedHanziTokens: string[],
  correctOrder: string[]
): boolean {
  if (selectedHanziTokens.length !== correctOrder.length) return false;
  return selectedHanziTokens.every((token, idx) => token === correctOrder[idx]);
}

export function checkErrorSpotting(
  selectedSegmentIndex: number | null,
  selectedOptionIndex: number | null,
  exercise: Pick<ErrorSpottingExercise, 'errorSegmentIndex' | 'correctOptionIndex'>
): boolean {
  return (
    selectedSegmentIndex === exercise.errorSegmentIndex &&
    selectedOptionIndex === exercise.correctOptionIndex
  );
}

/**
 * Return local YYYY-MM-DD string for streak calculations.
 */
export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Update daily streak when the user completes a learning activity.
 */
export function updateDailyStreak(
  currentStreak: number,
  lastActiveDate: string,
  todayKey: string
): { streak: number; lastActiveDate: string } {
  if (lastActiveDate === todayKey) {
    return { streak: Math.max(1, currentStreak), lastActiveDate: todayKey };
  }

  const prevDate = new Date(`${lastActiveDate}T00:00:00`);
  const todayDate = new Date(`${todayKey}T00:00:00`);
  const diffDays = Math.round(
    (todayDate.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000)
  );

  if (diffDays === 1) {
    return { streak: currentStreak + 1, lastActiveDate: todayKey };
  }
  return { streak: 1, lastActiveDate: todayKey };
}

/**
 * Compute end-of-unit celebration metrics.
 */
export function computeUnitSummary(
  outcomes: QuizAttemptOutcome[],
  baseBonusXp: number,
  vocabCount: number
): UnitCompletionSummary {
  const totalQuestions = outcomes.length;
  const correctCount = outcomes.filter((o) => o.isCorrect).length;
  const accuracyPercent =
    totalQuestions === 0 ? 100 : Math.round((correctCount / totalQuestions) * 100);
  const quizXp = outcomes.reduce((acc, o) => acc + o.xpEarned, 0);
  const perfectBonus = accuracyPercent === 100 && totalQuestions > 0 ? 15 : 0;

  return {
    totalQuestions,
    correctCount,
    accuracyPercent,
    totalXpEarned: quizXp + baseBonusXp + perfectBonus,
    srsCardsQueued: vocabCount,
  };
}

export function formatAudioTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function checkMinimalPairTone(selectedIndex: number, correctIndex: 0 | 1): boolean {
  return selectedIndex === correctIndex;
}

export function checkConversationalTurn(selectedIndex: number, correctIndex: number): boolean {
  return selectedIndex === correctIndex;
}

export function checkRadicalMatch(selectedIndex: number, correctIndex: number): boolean {
  return selectedIndex === correctIndex;
}

/**
 * Computes rolling accuracy ratio (0..1) per skill domain for UnitProgressRecord.
 */
export function computeSkillDomainScores(
  outcomes: QuizAttemptOutcome[]
): { listenSpeak: number; hanzi: number; grammar: number } {
  const buckets = {
    listening_speaking: { total: 0, correct: 0 },
    hanzi: { total: 0, correct: 0 },
    grammar: { total: 0, correct: 0 },
  };

  for (const outcome of outcomes) {
    if (!outcome.skillDomain) continue;
    buckets[outcome.skillDomain].total++;
    if (outcome.isCorrect) buckets[outcome.skillDomain].correct++;
  }

  const ratio = (b: { total: number; correct: number }) =>
    b.total === 0 ? 1 : Math.round((b.correct / b.total) * 1000) / 1000;

  return {
    listenSpeak: ratio(buckets.listening_speaking),
    hanzi: ratio(buckets.hanzi),
    grammar: ratio(buckets.grammar),
  };
}

