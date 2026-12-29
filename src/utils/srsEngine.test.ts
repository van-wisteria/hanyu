import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateNextReview,
  createInitialSrsItem,
  formatIntervalLabel,
  getDueItems,
  getMasteryLabel,
  isItemDue,
  qualityFromQuizResult,
} from './srsEngine';

const BASE_TIME = new Date('2026-06-01T10:00:00.000Z');

function makeSampleItem() {
  return createInitialSrsItem(
    {
      id: 'vocab_ma',
      hanzi: '吗',
      pinyin: 'ma',
      meaningId: 'partikel tanya (apakah)',
      radical: '口 (mulut)',
      phoneticComponent: '马 (kuda)',
      mnemonic: 'Mulut bertanya saat melihat kuda.',
    },
    'hsk1-u01',
    BASE_TIME
  );
}

test('createInitialSrsItem initializes SM-2 defaults and is immediately due', () => {
  const item = makeSampleItem();
  assert.equal(item.repetition, 0);
  assert.equal(item.interval, 0);
  assert.equal(item.easeFactor, 2.5);
  assert.equal(isItemDue(item, BASE_TIME), true);
  assert.equal(getMasteryLabel(item), 'Baru');
});

test('calculateNextReview follows SM-2 intervals 1 -> 6 -> round(6 * EF) on quality 4/5', () => {
  const initial = makeSampleItem();

  // Review 1 (quality 4): rep 0 -> 1, interval = 1 day, EF stays 2.5
  const r1 = calculateNextReview(initial, 4, BASE_TIME);
  assert.equal(r1.repetition, 1);
  assert.equal(r1.interval, 1);
  assert.equal(r1.easeFactor, 2.5);
  assert.equal(r1.nextReviewDate, '2026-06-02T10:00:00.000Z');
  assert.equal(getMasteryLabel(r1), 'Dipelajari');

  // Review 2 (quality 5): rep 1 -> 2, interval = 6 days, EF increases to 2.6
  const t2 = new Date('2026-06-02T10:00:00.000Z');
  const r2 = calculateNextReview(r1, 5, t2);
  assert.equal(r2.repetition, 2);
  assert.equal(r2.interval, 6);
  assert.equal(r2.easeFactor, 2.6);
  assert.equal(r2.nextReviewDate, '2026-06-08T10:00:00.000Z');

  // Review 3 (quality 4): rep 2 -> 3, interval = round(6 * 2.6) = 16 days
  const t3 = new Date('2026-06-08T10:00:00.000Z');
  const r3 = calculateNextReview(r2, 4, t3);
  assert.equal(r3.repetition, 3);
  assert.equal(r3.interval, 16);
  assert.equal(getMasteryLabel(r3), 'Dikuasai');
});

test('calculateNextReview resets repetition on quality < 3 and clamps easeFactor >= 1.3', () => {
  let item = makeSampleItem();
  item = calculateNextReview(item, 4, BASE_TIME);
  item = calculateNextReview(item, 4, BASE_TIME);
  assert.equal(item.repetition, 2);

  // Repeatedly fail to verify easeFactor never drops below 1.3
  for (let i = 0; i < 6; i++) {
    item = calculateNextReview(item, 0, BASE_TIME);
  }
  assert.equal(item.repetition, 0);
  assert.equal(item.interval, 1);
  assert.equal(item.easeFactor, 1.3);
});

test('getDueItems filters future items and sorts overdue items earliest first', () => {
  const overdue = {
    ...makeSampleItem(),
    id: 'overdue',
    nextReviewDate: '2026-05-30T10:00:00.000Z',
  };
  const dueNow = {
    ...makeSampleItem(),
    id: 'due_now',
    nextReviewDate: '2026-06-01T10:00:00.000Z',
  };
  const future = {
    ...makeSampleItem(),
    id: 'future',
    nextReviewDate: '2026-06-05T10:00:00.000Z',
  };

  const due = getDueItems([future, dueNow, overdue], BASE_TIME);
  assert.deepEqual(
    due.map((i) => i.id),
    ['overdue', 'due_now']
  );
});

test('qualityFromQuizResult and formatIntervalLabel produce expected outputs', () => {
  assert.equal(qualityFromQuizResult(true, false), 4);
  assert.equal(qualityFromQuizResult(true, true), 3);
  assert.equal(qualityFromQuizResult(false, false), 1);
  assert.equal(formatIntervalLabel(0), 'Hari ini');
  assert.equal(formatIntervalLabel(1), '1 hari lagi');
  assert.equal(formatIntervalLabel(6), '6 hari lagi');
});
