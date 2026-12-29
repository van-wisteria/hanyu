import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { AUTHORED_UNITS_V2, getAuthoredUnitV2 } from './index';
import { validateUnitContentV2 } from '../../../utils/curriculumValidator';
import {
  checkConversationalTurn,
  checkMinimalPairTone,
  checkRadicalMatch,
  computeSkillDomainScores,
} from '../../../utils/lessonHelpers';

const require = createRequire(import.meta.url);

test('Batch 1 (m0-u01 & m0-u02) pass validateUnitContentV2 with zero errors and warnings', () => {
  assert.ok(AUTHORED_UNITS_V2.length >= 2);

  const u1 = getAuthoredUnitV2('m0-u01');
  const u2 = getAuthoredUnitV2('m0-u02');
  assert.ok(u1, 'm0-u01 missing');
  assert.ok(u2, 'm0-u02 missing');

  const u1Issues = validateUnitContentV2(u1, new Set());
  assert.equal(u1Issues.length, 0, JSON.stringify(u1Issues, null, 2));

  const u2Issues = validateUnitContentV2(u2, new Set(['m0-u01']));
  assert.equal(u2Issues.length, 0, JSON.stringify(u2Issues, null, 2));
});

test('Batch 1 meets exact Modul 0 density, hanziTrack (4 write / 6 read), 50/30/20 ratio, and new exercise types', () => {
  for (const unit of AUTHORED_UNITS_V2.filter((u) => u.hsk3Band === 0)) {
    assert.equal(unit.sessions.length, 5, `${unit.unitId} sessions`);
    assert.equal(unit.vocabulary.length, 10, `${unit.unitId} vocab`);
    assert.equal(unit.exercises.length, 16, `${unit.unitId} exercises`);

    const writeCount = unit.vocabulary.filter((v) => v.hanziTrack === 'read_and_write').length;
    const readCount = unit.vocabulary.filter((v) => v.hanziTrack === 'read_only').length;
    assert.equal(writeCount, 4, `${unit.unitId} read_and_write count`);
    assert.equal(readCount, 6, `${unit.unitId} read_only count`);

    const domainCounts = { listening_speaking: 0, hanzi: 0, grammar: 0 };
    const types = new Set<string>();
    for (const ex of unit.exercises) {
      domainCounts[ex.skillDomain]++;
      types.add(ex.type);

      if (ex.type === 'hanzi_stroke_practice') {
        const hw = require(`hanzi-writer-data/${ex.character}`) as { strokes: unknown[] };
        assert.equal(
          ex.strokes,
          hw.strokes.length,
          `${ex.id} stroke mismatch for ${ex.character}: expected ${hw.strokes.length}, got ${ex.strokes}`
        );
      }
    }

    assert.equal(domainCounts.listening_speaking, 8, `${unit.unitId} listening_speaking`);
    assert.equal(domainCounts.hanzi, 5, `${unit.unitId} hanzi`);
    assert.equal(domainCounts.grammar, 3, `${unit.unitId} grammar`);

    for (const requiredType of [
      'minimal_pair_tone',
      'shadowing_drill',
      'conversational_turn',
      'radical_match',
      'hanzi_stroke_practice',
    ]) {
      assert.ok(types.has(requiredType), `${unit.unitId} missing type ${requiredType}`);
    }

    // Teacher Talk & Immersion Roleplay checks
    assert.ok(unit.teacherTalk.podcastScript.length > 200, `${unit.unitId} podcast script too short`);
    assert.ok(unit.teacherTalk.visualPosterBlocks.length >= 4, `${unit.unitId} poster blocks`);
    assert.ok(unit.videoImmersion.dialogue.length >= 4, `${unit.unitId} immersion dialogue`);
    assert.ok(unit.videoImmersion.checkpoints.length >= 2, `${unit.unitId} immersion checkpoints`);
    assert.ok(unit.videoImmersion.roleplayScenario, `${unit.unitId} missing roleplayScenario`);
    assert.ok(
      unit.videoImmersion.roleplayScenario!.canDoPassCriteria.length >= 3,
      `${unit.unitId} missing Can-Do criteria`
    );
  }
});

test('New exercise evaluators and computeSkillDomainScores behave accurately', () => {
  assert.equal(checkMinimalPairTone(1, 1), true);
  assert.equal(checkMinimalPairTone(0, 1), false);
  assert.equal(checkConversationalTurn(0, 0), true);
  assert.equal(checkRadicalMatch(2, 0), false);

  const scores = computeSkillDomainScores([
    { exerciseId: '1', isCorrect: true, xpEarned: 10, skillDomain: 'listening_speaking' },
    { exerciseId: '2', isCorrect: false, xpEarned: 0, skillDomain: 'listening_speaking' },
    { exerciseId: '3', isCorrect: true, xpEarned: 10, skillDomain: 'hanzi' },
    { exerciseId: '4', isCorrect: true, xpEarned: 10, skillDomain: 'grammar' },
  ]);
  assert.deepEqual(scores, { listenSpeak: 0.5, hanzi: 1, grammar: 1 });
});
