import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMPLE_UNITS } from '../data/units';
import { createInitialSrsItem, calculateNextReview } from './srsEngine';
import {
  buildCombinedReviewQueue,
  extractHanziCharacters,
  getCompoundWordExamples,
  getUnlockedHanziEntries,
  isValidSingleCjkChar,
  qualityFromStrokePractice,
} from './hanziHelpers';

test('isValidSingleCjkChar allows single CJK ideographs and rejects traversal or multi-char inputs', () => {
  assert.equal(isValidSingleCjkChar('妈'), true);
  assert.equal(isValidSingleCjkChar('好'), true);
  assert.equal(isValidSingleCjkChar('你好'), false);
  assert.equal(isValidSingleCjkChar('../etc/passwd'), false);
  assert.equal(isValidSingleCjkChar('a'), false);
  assert.equal(isValidSingleCjkChar(''), false);
});

test('extractHanziCharacters deduplicates CJK characters and skips punctuation', () => {
  assert.deepEqual(extractHanziCharacters('谢谢你！'), ['谢', '你']);
  assert.deepEqual(extractHanziCharacters('老师'), ['老', '师']);
  assert.deepEqual(extractHanziCharacters('Nǐ hǎo!'), []);
});

test('getUnlockedHanziEntries maps SRS mastery labels accurately across unlocked units', () => {
  const now = new Date('2026-06-01T00:00:00Z');
  const vocabMa = SAMPLE_UNITS[0].vocabulary[0]; // 妈
  let mastered = createInitialSrsItem(vocabMa, 'm0-u01', now);
  mastered = calculateNextReview(mastered, 5, now);
  mastered = calculateNextReview(mastered, 5, now);
  mastered = calculateNextReview(mastered, 5, now);

  const vocabNi = SAMPLE_UNITS[0].vocabulary[2]; // 你
  const learning = calculateNextReview(createInitialSrsItem(vocabNi, 'm0-u01', now), 4, now);

  const entries = getUnlockedHanziEntries(SAMPLE_UNITS, [mastered, learning]);
  assert.ok(entries.length >= 10, 'Expected at least 10 unique Hanzi characters');

  const maEntry = entries.find((e) => e.character === '妈');
  const niEntry = entries.find((e) => e.character === '你');
  const haoEntry = entries.find((e) => e.character === '好');

  assert.equal(maEntry?.mastery, 'Dikuasai');
  assert.equal(niEntry?.mastery, 'Dipelajari');
  assert.equal(haoEntry?.mastery, 'Baru');
  assert.ok((maEntry?.compounds.length ?? 0) >= 2);
});

test('getCompoundWordExamples returns practical compound words containing the character', () => {
  const compounds = getCompoundWordExamples('好', SAMPLE_UNITS);
  assert.ok(compounds.length >= 2);
  assert.ok(compounds.some((c) => c.hanzi.includes('好')));
});

test('qualityFromStrokePractice maps stroke accuracy into SM-2 scores', () => {
  assert.equal(qualityFromStrokePractice(0, 6), 5);
  assert.equal(qualityFromStrokePractice(1, 6), 4);
  assert.equal(qualityFromStrokePractice(3, 6), 3);
  assert.equal(qualityFromStrokePractice(6, 6), 1);
});

test('buildCombinedReviewQueue alternates flashcard and stroke drills in mixed mode', () => {
  const now = new Date('2026-06-01T00:00:00Z');
  const due = SAMPLE_UNITS[0].vocabulary.slice(0, 4).map((v) =>
    createInitialSrsItem(v, 'm0-u01', now)
  );

  const mixed = buildCombinedReviewQueue(due, 'mixed');
  assert.deepEqual(
    mixed.map((s) => s.mode),
    ['flashcard', 'stroke', 'flashcard', 'stroke']
  );

  const mixedOffset = buildCombinedReviewQueue(due, 'mixed', 1);
  assert.deepEqual(
    mixedOffset.map((s) => s.mode),
    ['stroke', 'flashcard', 'stroke', 'flashcard']
  );

  const strokeOnly = buildCombinedReviewQueue(due, 'stroke');
  assert.ok(strokeOnly.every((s) => s.mode === 'stroke' && isValidSingleCjkChar(s.practiceChar)));
});
