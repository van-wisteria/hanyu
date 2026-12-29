import { SrsItem, SrsQuality, VocabItem } from '../types/app';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Standard SuperMemo-2 (SM-2) Spaced Repetition Algorithm.
 *
 * Quality ratings:
 * - 5: Perfect recall (Mudah)
 * - 4: Correct with slight hesitation (Baik)
 * - 3: Correct with effort (Susah)
 * - 2: Incorrect, seemed familiar
 * - 1: Incorrect, remembered after seeing answer (Ulangi)
 * - 0: Complete blackout
 */
export function calculateNextReview(
  item: SrsItem,
  quality: SrsQuality,
  now: Date = new Date()
): SrsItem {
  const clampedQuality = Math.max(0, Math.min(5, Math.round(quality))) as SrsQuality;
  const prevEase = Number.isFinite(item.easeFactor) ? item.easeFactor : 2.5;
  const prevInterval = Math.max(0, Number.isFinite(item.interval) ? item.interval : 0);
  const prevRepetition = Math.max(0, Math.floor(item.repetition || 0));

  // SM-2 Ease Factor update formula
  const rawEase =
    prevEase + (0.1 - (5 - clampedQuality) * (0.08 + (5 - clampedQuality) * 0.02));
  const nextEaseFactor = Math.min(
    5.0,
    Math.max(1.3, Number(rawEase.toFixed(2)))
  );

  let nextRepetition: number;
  let nextInterval: number;

  if (clampedQuality < 3) {
    // Failed recall: reset repetition counter and schedule for 1 day (or immediate re-study)
    nextRepetition = 0;
    nextInterval = 1;
  } else {
    if (prevRepetition === 0) {
      nextInterval = 1;
    } else if (prevRepetition === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.min(3650, Math.max(1, Math.round(prevInterval * prevEase)));
    }
    nextRepetition = prevRepetition + 1;
  }

  const reviewedIso = now.toISOString();
  const nextReviewIso = new Date(now.getTime() + nextInterval * MS_PER_DAY).toISOString();

  return {
    ...item,
    interval: nextInterval,
    repetition: nextRepetition,
    easeFactor: nextEaseFactor,
    nextReviewDate: nextReviewIso,
    lastReviewedAt: reviewedIso,
  };
}

/**
 * Create a brand-new SRS card from a Unit vocabulary item.
 * By default it is immediately due (nextReviewDate = now) so learners can review newly learned words right away.
 */
export function createInitialSrsItem(
  vocab: Pick<
    VocabItem,
    'id' | 'hanzi' | 'pinyin' | 'meaningId' | 'radical' | 'phoneticComponent' | 'mnemonic'
  >,
  unitId: string,
  now: Date = new Date()
): SrsItem {
  return {
    id: vocab.id,
    unitId,
    hanzi: vocab.hanzi,
    pinyin: vocab.pinyin,
    meaningId: vocab.meaningId,
    radical: vocab.radical,
    phoneticComponent: vocab.phoneticComponent,
    mnemonic: vocab.mnemonic,
    interval: 0,
    repetition: 0,
    easeFactor: 2.5,
    nextReviewDate: now.toISOString(),
    lastReviewedAt: '',
  };
}

/**
 * Check if an SRS item is currently due for review.
 */
export function isItemDue(item: SrsItem, now: Date = new Date()): boolean {
  const dueTs = Date.parse(item.nextReviewDate);
  if (Number.isNaN(dueTs)) return true;
  return dueTs <= now.getTime();
}

/**
 * Return all due SRS items sorted oldest-due first (most urgent first).
 */
export function getDueItems(items: SrsItem[], now: Date = new Date()): SrsItem[] {
  return items
    .filter((item) => isItemDue(item, now))
    .sort((a, b) => Date.parse(a.nextReviewDate) - Date.parse(b.nextReviewDate));
}

/**
 * Map a quiz exercise outcome into an SM-2 quality score.
 */
export function qualityFromQuizResult(isCorrect: boolean, usedHint = false): SrsQuality {
  if (!isCorrect) return 1;
  return usedHint ? 3 : 4;
}

/**
 * Derive learner mastery badge from SM-2 progress.
 */
export function getMasteryLabel(item: Pick<SrsItem, 'repetition' | 'interval'>): 'Baru' | 'Dipelajari' | 'Dikuasai' {
  if (item.repetition >= 3 && item.interval >= 6) return 'Dikuasai';
  if (item.repetition >= 1) return 'Dipelajari';
  return 'Baru';
}

/**
 * Human-readable Indonesian label for next review interval.
 */
export function formatIntervalLabel(intervalDays: number): string {
  if (intervalDays <= 0) return 'Hari ini';
  if (intervalDays === 1) return '1 hari lagi';
  if (intervalDays < 30) return `${intervalDays} hari lagi`;
  const months = Math.round(intervalDays / 30);
  return `${months} bulan lagi`;
}
