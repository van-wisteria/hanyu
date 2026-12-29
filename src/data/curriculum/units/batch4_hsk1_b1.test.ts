import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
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

const MODUL_0_IDS = ['m0-u01', 'm0-u02', 'm0-u03', 'm0-u04', 'm0-u05', 'm0-u06'];

test('HSK 3.0 L1 Batch 1 (hsk3-l1-u01 & hsk3-l1-u02) pass validateUnitContentV2 with zero errors/warnings', () => {
  const u1 = getAuthoredUnitV2('hsk3-l1-u01');
  const u2 = getAuthoredUnitV2('hsk3-l1-u02');
  assert.ok(u1, 'hsk3-l1-u01 missing');
  assert.ok(u2, 'hsk3-l1-u02 missing');

  const u1Issues = validateUnitContentV2(u1, new Set(MODUL_0_IDS));
  assert.equal(u1Issues.length, 0, JSON.stringify(u1Issues, null, 2));

  const u2Issues = validateUnitContentV2(u2, new Set([...MODUL_0_IDS, 'hsk3-l1-u01']));
  assert.equal(u2Issues.length, 0, JSON.stringify(u2Issues, null, 2));
});

test('HSK 3.0 L1 Batch 1 meets density (25 vocab, 5 write / 20 read, 18 exercises 9/5/4), ~22% spiral, audioUrl & exact strokes', () => {
  const units = [getAuthoredUnitV2('hsk3-l1-u01')!, getAuthoredUnitV2('hsk3-l1-u02')!];

  for (const unit of units) {
    assert.equal(unit.sessions.length, 5, `${unit.unitId} sessions`);
    assert.equal(unit.vocabulary.length, 25, `${unit.unitId} vocab`);
    assert.equal(unit.exercises.length, 18, `${unit.unitId} exercises`);

    const writeVocab = unit.vocabulary.filter((v) => v.hanziTrack === 'read_and_write');
    const readVocab = unit.vocabulary.filter((v) => v.hanziTrack === 'read_only');
    assert.equal(writeVocab.length, 5, `${unit.unitId} read_and_write count`);
    assert.equal(readVocab.length, 20, `${unit.unitId} read_only count`);

    // Check every vocab item has static audioUrl and matching total stroke count
    const vocabIdsInSessions = new Set([
      ...(unit.sessions[0].vocabIds ?? []),
      ...(unit.sessions[1].vocabIds ?? []),
    ]);
    assert.equal(vocabIdsInSessions.size, 25, `${unit.unitId} all 25 vocab assigned to s1+s2`);

    for (const v of unit.vocabulary) {
      assert.ok(
        v.audioUrl?.startsWith(`/assets/audio/${unit.unitId}/`),
        `${v.id} missing static audioUrl`
      );
      assert.ok(
        v.exampleSentence.audioUrl?.startsWith(`/assets/audio/${unit.unitId}/`),
        `${v.id} missing example audioUrl`
      );
      let expectedStrokes = 0;
      for (const ch of v.hanzi) {
        const hw = require(`hanzi-writer-data/${ch}`) as { strokes: unknown[] };
        expectedStrokes += hw.strokes.length;
      }
      assert.equal(
        v.strokes,
        expectedStrokes,
        `${v.id} (${v.hanzi}) stroke sum mismatch: expected ${expectedStrokes}, got ${v.strokes}`
      );
    }

    const domainCounts = { listening_speaking: 0, hanzi: 0, grammar: 0 };
    const types = new Set<string>();
    const coveredWriteChars = new Set<string>();
    let spiralCount = 0;

    for (const ex of unit.exercises) {
      domainCounts[ex.skillDomain]++;
      types.add(ex.type);
      if (ex.isSpiralReview) {
        spiralCount++;
        assert.ok(ex.sourceUnitId, `${ex.id} spiral exercise missing sourceUnitId`);
      }
      if (ex.type === 'hanzi_stroke_practice') {
        coveredWriteChars.add(ex.character);
        const hw = require(`hanzi-writer-data/${ex.character}`) as { strokes: unknown[] };
        assert.equal(
          ex.strokes,
          hw.strokes.length,
          `${ex.id} stroke mismatch for ${ex.character}: expected ${hw.strokes.length}, got ${ex.strokes}`
        );
      }
      if (ex.type === 'radical_match') {
        coveredWriteChars.add(ex.targetChar);
      }
      if (
        ex.type === 'audio_choice' ||
        ex.type === 'minimal_pair_tone' ||
        ex.type === 'shadowing_drill'
      ) {
        assert.ok(
          ex.audioUrl?.startsWith(`/assets/audio/${unit.unitId}/`),
          `${ex.id} missing static audioUrl`
        );
      }
      if (ex.type === 'conversational_turn') {
        assert.ok(
          ex.interlocutorLine.audioUrl?.startsWith(`/assets/audio/${unit.unitId}/`),
          `${ex.id} missing interlocutor static audioUrl`
        );
      }
    }

    assert.equal(domainCounts.listening_speaking, 9, `${unit.unitId} listening_speaking`);
    assert.equal(domainCounts.hanzi, 5, `${unit.unitId} hanzi`);
    assert.equal(domainCounts.grammar, 4, `${unit.unitId} grammar`);
    assert.equal(spiralCount, 4, `${unit.unitId} expected 4 spiral exercises (22.2%)`);

    for (const wv of writeVocab) {
      assert.ok(
        coveredWriteChars.has(wv.hanzi),
        `${unit.unitId} write quota char ${wv.hanzi} not practiced in Hanzi exercises`
      );
    }

    for (const requiredType of [
      'audio_choice',
      'minimal_pair_tone',
      'shadowing_drill',
      'conversational_turn',
      'radical_match',
      'hanzi_stroke_practice',
      'sentence_builder',
      'error_spotting',
    ]) {
      assert.ok(types.has(requiredType), `${unit.unitId} missing type ${requiredType}`);
    }

    assert.ok(
      unit.teacherTalk.podcastAudioUrl?.startsWith(`/assets/audio/${unit.unitId}/`),
      `${unit.unitId} missing podcastAudioUrl`
    );
    assert.ok(unit.teacherTalk.podcastScript.length > 200, `${unit.unitId} podcast script too short`);
    assert.ok(unit.teacherTalk.visualPosterBlocks.length >= 4, `${unit.unitId} poster blocks`);
    assert.ok(unit.videoImmersion.dialogue.length >= 4, `${unit.unitId} immersion dialogue`);
    for (const line of unit.videoImmersion.dialogue) {
      assert.ok(
        line.audioUrl?.startsWith(`/assets/audio/${unit.unitId}/`),
        `${line.id} missing dialogue audioUrl`
      );
    }
    assert.ok(unit.videoImmersion.checkpoints.length >= 2, `${unit.unitId} immersion checkpoints`);
    assert.ok(unit.videoImmersion.roleplayScenario, `${unit.unitId} missing roleplayScenario`);
  }
});

test('Strict i+1 check: hsk3-l1-u01 dialogues and examples do not leak hsk3-l1-u02 target grammar/vocab', () => {
  const u1 = getAuthoredUnitV2('hsk3-l1-u01')!;
  const u2OnlyChars = ['哪', '谁', '的', '们', '也', '什', '国', '都', '汉', '语', '会', '说'];

  const textsToCheck: { label: string; text: string }[] = [
    ...u1.vocabulary.map((v) => ({ label: `vocab:${v.id}`, text: v.exampleSentence.hanzi })),
    ...u1.videoImmersion.dialogue.map((d) => ({ label: `dialogue:${d.id}`, text: d.hanzi })),
  ];

  for (const item of textsToCheck) {
    for (const ch of u2OnlyChars) {
      assert.ok(
        !item.text.includes(ch),
        `Strict i+1 violation in hsk3-l1-u01 ${item.label}: found future char '${ch}' in "${item.text}"`
      );
    }
  }
});

test('Manifest marks hsk3-l1-u01 & hsk3-l1-u02 as ready and full roadmap validation passes', () => {
  assert.equal(AUTHORED_UNITS_V2.length, 8);
  for (const id of ['hsk3-l1-u01', 'hsk3-l1-u02']) {
    const meta = CURRICULUM_ROADMAP.units.find((u) => u.unitId === id);
    assert.equal(meta?.contentStatus, 'ready', `${id} contentStatus should be ready`);
  }

  const report = validateCurriculumRoadmap(
    CURRICULUM_ROADMAP,
    GRAMMAR_MATRIX,
    FOUNDATION_M0_DATA
  );
  assert.equal(report.ok, true, JSON.stringify(report.issues, null, 2));
});
