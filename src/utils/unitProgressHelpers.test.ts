import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGlobalCompletedUnitsCount,
  computeLevelCompletionSummary,
  markSessionCompleted,
  mergeLegacyCompletedNodes,
  recordUnitCompletionProgress,
  resolveNodeStatus,
} from './unitProgressHelpers';
import { UnitProgressRecord } from '../types/curriculum';

test('markSessionCompleted deduplicates and caps completed sessions to 5', () => {
  let rec = markSessionCompleted(undefined, 'hsk3-l1-u01', 'u1', 1, 's1', '2026-12-28T00:00:00Z');
  assert.equal(rec.status, 'in_progress');
  assert.deepEqual(rec.completedSessionIds, ['s1']);

  rec = markSessionCompleted(rec, 'hsk3-l1-u01', 'u1', 1, 's1', '2026-12-28T00:01:00Z');
  assert.deepEqual(rec.completedSessionIds, ['s1']);

  for (const s of ['s2', 's3', 's4', 's5', 's6']) {
    rec = markSessionCompleted(rec, 'hsk3-l1-u01', 'u1', 1, s, '2026-12-28T00:02:00Z');
  }
  assert.equal(rec.completedSessionIds.length, 5);
});

test('recordUnitCompletionProgress preserves monotonic canDoPassed and bestAccuracy', () => {
  const first = recordUnitCompletionProgress(undefined, 'm0-u01', 'u1', 0, 92, {
    listenSpeak: 0.9,
    hanzi: 0.95,
    grammar: 0.88,
  });
  assert.equal(first.status, 'completed');
  assert.equal(first.canDoPassed, true);
  assert.equal(first.bestAccuracy, 92);
  assert.equal(first.attemptsCount, 1);

  const replay = recordUnitCompletionProgress(first, 'm0-u01', 'u1', 0, 50, {
    listenSpeak: 0.4,
    hanzi: 0.5,
    grammar: 0.6,
  });
  assert.equal(replay.canDoPassed, true);
  assert.equal(replay.bestAccuracy, 92);
  assert.equal(replay.attemptsCount, 2);
  assert.equal(replay.skillScores.listenSpeak, 0.9);
});

test('scales smoothly past 100 completed nodes without truncation', () => {
  const map: Record<string, UnitProgressRecord> = {};
  for (let i = 1; i <= 132; i++) {
    const id = `unit-${i}`;
    map[id] = recordUnitCompletionProgress(undefined, id, 'u1', 1, 100);
  }
  assert.equal(computeGlobalCompletedUnitsCount(map, []), 132);
});

test('mergeLegacyCompletedNodes migrates old completedNodes safely and computes level summary', () => {
  const merged = mergeLegacyCompletedNodes({}, ['m0-u01', 'hsk3-l1-u01'], 'u1');
  assert.equal(resolveNodeStatus('m0-u01', merged), 'completed');
  assert.equal(resolveNodeStatus('hsk3-l1-u01', merged), 'completed');
  assert.equal(resolveNodeStatus('hsk3-l1-u02', merged), 'not_started');

  const m0 = computeLevelCompletionSummary('M0', merged);
  assert.equal(m0.completedUnits, 1);
  assert.equal(m0.totalUnits, 6);
  assert.equal(m0.totalCheckpoints, 2);
});
