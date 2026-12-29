import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { getAuthoredCheckpoint } from '../checkpoints';
import { CURRICULUM_ROADMAP, GRAMMAR_MATRIX } from '../index';
import { getAuthoredUnitV2 } from './index';
import {
  validateCurriculumRoadmap,
  validateUnitContentV2,
} from '../../../utils/curriculumValidator';

const require = createRequire(import.meta.url);

test('Batch 2 (m0-u03 & m0-u04) pass validateUnitContentV2 with zero errors and warnings', () => {
  const u3 = getAuthoredUnitV2('m0-u03');
  const u4 = getAuthoredUnitV2('m0-u04');
  assert.ok(u3, 'm0-u03 missing');
  assert.ok(u4, 'm0-u04 missing');

  const u3Issues = validateUnitContentV2(u3, new Set(['m0-u01', 'm0-u02']));
  assert.equal(u3Issues.length, 0, JSON.stringify(u3Issues, null, 2));

  const u4Issues = validateUnitContentV2(u4, new Set(['m0-u01', 'm0-u02', 'm0-u03']));
  assert.equal(u4Issues.length, 0, JSON.stringify(u4Issues, null, 2));
});

test('Batch 2 units meet Modul 0 density, 4 write / 6 read, 50/30/20 ratio, >=20% spiral review, and exact stroke counts', () => {
  const batch2Units = [getAuthoredUnitV2('m0-u03')!, getAuthoredUnitV2('m0-u04')!];

  for (const unit of batch2Units) {
    assert.equal(unit.sessions.length, 5, `${unit.unitId} sessions`);
    assert.equal(unit.vocabulary.length, 10, `${unit.unitId} vocab`);
    assert.equal(unit.exercises.length, 16, `${unit.unitId} exercises`);

    const writeCount = unit.vocabulary.filter((v) => v.hanziTrack === 'read_and_write').length;
    const readCount = unit.vocabulary.filter((v) => v.hanziTrack === 'read_only').length;
    assert.equal(writeCount, 4, `${unit.unitId} read_and_write count`);
    assert.equal(readCount, 6, `${unit.unitId} read_only count`);

    const domainCounts = { listening_speaking: 0, hanzi: 0, grammar: 0 };
    const types = new Set<string>();
    let spiralCount = 0;

    for (const ex of unit.exercises) {
      domainCounts[ex.skillDomain]++;
      types.add(ex.type);
      if (ex.isSpiralReview) {
        spiralCount++;
        assert.ok(ex.sourceUnitId, `${ex.id} spiral exercise missing sourceUnitId`);
      }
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
    assert.ok(spiralCount >= 4, `${unit.unitId} expected >=20% spiral (4/16), got ${spiralCount}`);

    for (const requiredType of [
      'minimal_pair_tone',
      'shadowing_drill',
      'conversational_turn',
      'radical_match',
      'hanzi_stroke_practice',
    ]) {
      assert.ok(types.has(requiredType), `${unit.unitId} missing type ${requiredType}`);
    }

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

test('Checkpoint m0-cp-01 has 16 cumulative exercises (8/5/3), valid stroke counts, and evaluative roleplay mission', () => {
  const cp = getAuthoredCheckpoint('m0-cp-01');
  assert.ok(cp, 'm0-cp-01 missing');
  assert.deepEqual(cp.sourceUnitIds, ['m0-u01', 'm0-u02', 'm0-u03']);
  assert.equal(cp.exercises.length, 16);
  assert.equal(cp.isLevelFinalExam, false);

  const domainCounts = { listening_speaking: 0, hanzi: 0, grammar: 0 };
  for (const ex of cp.exercises) {
    domainCounts[ex.skillDomain]++;
    assert.equal(ex.isSpiralReview, true, `${ex.id} should be cumulative review`);
    assert.ok(
      cp.sourceUnitIds.includes(ex.sourceUnitId ?? ''),
      `${ex.id} sourceUnitId must belong to Block 1`
    );
    if (ex.type === 'hanzi_stroke_practice') {
      const hw = require(`hanzi-writer-data/${ex.character}`) as { strokes: unknown[] };
      assert.equal(
        ex.strokes,
        hw.strokes.length,
        `${ex.id} stroke mismatch for ${ex.character}: expected ${hw.strokes.length}, got ${ex.strokes}`
      );
    }
  }

  assert.equal(domainCounts.listening_speaking, 8);
  assert.equal(domainCounts.hanzi, 5);
  assert.equal(domainCounts.grammar, 3);
  assert.ok(cp.roleplayMission.canDoPassCriteria.length >= 3);
  assert.ok(cp.roleplayMission.targetTurns >= 3);
});

test('Roadmap manifest marks m0-u03, m0-u04, and m0-cp-01 as published and passes full validation', () => {
  const u3Meta = CURRICULUM_ROADMAP.units.find((u) => u.unitId === 'm0-u03');
  const u4Meta = CURRICULUM_ROADMAP.units.find((u) => u.unitId === 'm0-u04');
  const cp1Meta = CURRICULUM_ROADMAP.checkpoints.find((c) => c.checkpointId === 'm0-cp-01');

  assert.equal(u3Meta?.contentStatus, 'published');
  assert.equal(u4Meta?.contentStatus, 'published');
  assert.equal(cp1Meta?.contentStatus, 'published');

  const report = validateCurriculumRoadmap(CURRICULUM_ROADMAP, GRAMMAR_MATRIX);
  assert.equal(report.ok, true, JSON.stringify(report.issues, null, 2));
});
