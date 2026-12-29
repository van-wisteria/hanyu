import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { getAuthoredCheckpoint } from '../checkpoints';
import {
  CURRICULUM_ROADMAP,
  FOUNDATION_M0_DATA,
  GRAMMAR_MATRIX,
} from '../index';
import { AUTHORED_UNITS_V2, getAuthoredUnitV2 } from './index';
import {
  validateCurriculumRoadmap,
  validateUnitContentV2,
} from '../../../utils/curriculumValidator';

const require = createRequire(import.meta.url);

test('Batch 3 (m0-u05 & m0-u06) pass validateUnitContentV2 with zero errors and warnings', () => {
  const u5 = getAuthoredUnitV2('m0-u05');
  const u6 = getAuthoredUnitV2('m0-u06');
  assert.ok(u5, 'm0-u05 missing');
  assert.ok(u6, 'm0-u06 missing');

  const u5Issues = validateUnitContentV2(
    u5,
    new Set(['m0-u01', 'm0-u02', 'm0-u03', 'm0-u04'])
  );
  assert.equal(u5Issues.length, 0, JSON.stringify(u5Issues, null, 2));

  const u6Issues = validateUnitContentV2(
    u6,
    new Set(['m0-u01', 'm0-u02', 'm0-u03', 'm0-u04', 'm0-u05'])
  );
  assert.equal(u6Issues.length, 0, JSON.stringify(u6Issues, null, 2));
});

test('Batch 3 units meet density, 4 write / 6 read, 50/30/20 ratio, >=20% spiral review, and exact stroke counts', () => {
  const batch3Units = [getAuthoredUnitV2('m0-u05')!, getAuthoredUnitV2('m0-u06')!];

  for (const unit of batch3Units) {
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
  }
});

test('m0-u06 covers all 8 basic strokes, 7 stroke order rules, and 24 core radicals', () => {
  const u6 = getAuthoredUnitV2('m0-u06')!;
  const serializedPoster = JSON.stringify(u6.teacherTalk.visualPosterBlocks);

  for (const st of FOUNDATION_M0_DATA.basicStrokes) {
    assert.ok(serializedPoster.includes(st.nameZh), `m0-u06 missing basic stroke ${st.nameZh}`);
  }
  for (const rule of FOUNDATION_M0_DATA.strokeOrderRules) {
    assert.ok(
      serializedPoster.includes(rule.sampleChar),
      `m0-u06 missing stroke order rule sample ${rule.sampleChar}`
    );
  }
  for (const rad of FOUNDATION_M0_DATA.coreRadicals) {
    assert.ok(
      serializedPoster.includes(rad.radical),
      `m0-u06 missing core radical ${rad.radical}`
    );
  }
});

test('Pre-A1 final exam m0-cp-02 has 24 cumulative exercises (12/7/5), all 6 source units, valid strokes, and graduation roleplay', () => {
  const cp2 = getAuthoredCheckpoint('m0-cp-02');
  assert.ok(cp2, 'm0-cp-02 missing');
  assert.equal(cp2.isLevelFinalExam, true);
  assert.deepEqual(cp2.sourceUnitIds, [
    'm0-u01',
    'm0-u02',
    'm0-u03',
    'm0-u04',
    'm0-u05',
    'm0-u06',
  ]);
  assert.equal(cp2.exercises.length, 24);

  const domainCounts = { listening_speaking: 0, hanzi: 0, grammar: 0 };
  const coveredUnits = new Set<string>();

  for (const ex of cp2.exercises) {
    domainCounts[ex.skillDomain]++;
    assert.equal(ex.isSpiralReview, true, `${ex.id} must be cumulative review`);
    assert.ok(
      cp2.sourceUnitIds.includes(ex.sourceUnitId ?? ''),
      `${ex.id} sourceUnitId must belong to Modul 0`
    );
    coveredUnits.add(ex.sourceUnitId!);

    if (ex.type === 'hanzi_stroke_practice') {
      const hw = require(`hanzi-writer-data/${ex.character}`) as { strokes: unknown[] };
      assert.equal(
        ex.strokes,
        hw.strokes.length,
        `${ex.id} stroke mismatch for ${ex.character}: expected ${hw.strokes.length}, got ${ex.strokes}`
      );
    }
  }

  for (const uId of cp2.sourceUnitIds) {
    assert.ok(coveredUnits.has(uId), `m0-cp-02 should cover exercises from ${uId}`);
  }

  assert.equal(domainCounts.listening_speaking, 12);
  assert.equal(domainCounts.hanzi, 7);
  assert.equal(domainCounts.grammar, 5);
  assert.ok(cp2.roleplayMission.canDoPassCriteria.length >= 4);
  assert.ok(cp2.roleplayMission.targetTurns >= 4);
});

test('All 6 Modul 0 units and both checkpoints are published and roadmap passes validation', () => {
  assert.ok(AUTHORED_UNITS_V2.length >= 6);
  for (const id of ['m0-u01', 'm0-u02', 'm0-u03', 'm0-u04', 'm0-u05', 'm0-u06']) {
    const meta = CURRICULUM_ROADMAP.units.find((u) => u.unitId === id);
    assert.equal(meta?.contentStatus, 'published', `${id} should be published`);
  }
  for (const cpId of ['m0-cp-01', 'm0-cp-02']) {
    const cpMeta = CURRICULUM_ROADMAP.checkpoints.find((c) => c.checkpointId === cpId);
    assert.equal(cpMeta?.contentStatus, 'published', `${cpId} should be published`);
  }

  const report = validateCurriculumRoadmap(
    CURRICULUM_ROADMAP,
    GRAMMAR_MATRIX,
    FOUNDATION_M0_DATA
  );
  assert.equal(report.ok, true, JSON.stringify(report.issues, null, 2));
});
