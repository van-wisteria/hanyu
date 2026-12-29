import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAudioChoice,
  checkErrorSpotting,
  checkSentenceOrder,
  computeUnitSummary,
  formatAudioTime,
  updateDailyStreak,
} from './lessonHelpers';

test('checkAudioChoice validates option index accurately', () => {
  assert.equal(checkAudioChoice(1, 1), true);
  assert.equal(checkAudioChoice(0, 2), false);
});

test('checkSentenceOrder matches exact Hanzi token sequence', () => {
  assert.equal(
    checkSentenceOrder(['他', '是', '老师', '吗', '？'], ['他', '是', '老师', '吗', '？']),
    true
  );
  assert.equal(
    checkSentenceOrder(['他', '老师', '是', '吗', '？'], ['他', '是', '老师', '吗', '？']),
    false
  );
  assert.equal(checkSentenceOrder(['他', '是'], ['他', '是', '老师']), false);
});

test('checkErrorSpotting requires both faulty segment and correct fix', () => {
  const ex = { errorSegmentIndex: 4, correctOptionIndex: 0 };
  assert.equal(checkErrorSpotting(4, 0, ex), true);
  assert.equal(checkErrorSpotting(4, 1, ex), false);
  assert.equal(checkErrorSpotting(2, 0, ex), false);
  assert.equal(checkErrorSpotting(null, 0, ex), false);
});

test('updateDailyStreak increments on consecutive day, preserves same day, resets on gap', () => {
  assert.deepEqual(updateDailyStreak(3, '2026-06-01', '2026-06-01'), {
    streak: 3,
    lastActiveDate: '2026-06-01',
  });
  assert.deepEqual(updateDailyStreak(3, '2026-06-01', '2026-06-02'), {
    streak: 4,
    lastActiveDate: '2026-06-02',
  });
  assert.deepEqual(updateDailyStreak(5, '2026-06-01', '2026-06-05'), {
    streak: 1,
    lastActiveDate: '2026-06-05',
  });
});

test('computeUnitSummary computes accuracy, XP, and perfect bonus', () => {
  const perfect = computeUnitSummary(
    [
      { exerciseId: '1', isCorrect: true, xpEarned: 10 },
      { exerciseId: '2', isCorrect: true, xpEarned: 10 },
    ],
    25,
    4
  );
  assert.equal(perfect.accuracyPercent, 100);
  assert.equal(perfect.totalXpEarned, 60); // 20 + 25 + 15 perfect bonus
  assert.equal(perfect.srsCardsQueued, 4);

  const partial = computeUnitSummary(
    [
      { exerciseId: '1', isCorrect: true, xpEarned: 10 },
      { exerciseId: '2', isCorrect: false, xpEarned: 0 },
    ],
    25,
    4
  );
  assert.equal(partial.accuracyPercent, 50);
  assert.equal(partial.totalXpEarned, 35); // 10 + 25
});

test('formatAudioTime formats mm:ss cleanly', () => {
  assert.equal(formatAudioTime(0), '0:00');
  assert.equal(formatAudioTime(65), '1:05');
  assert.equal(formatAudioTime(240), '4:00');
});
