import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CURRICULUM_ROADMAP,
  FOUNDATION_M0_DATA,
  GRAMMAR_MATRIX,
  selectSmartLaoshiVocab,
} from '../data/curriculum';
import {
  validateCurriculumRoadmap,
  validateUnitContentV2,
} from './curriculumValidator';
import { UnitDataV2 } from '../types/curriculum';

test('Master HSK 3.0 × CEFR roadmap passes all structural and official quota checks', () => {
  const report = validateCurriculumRoadmap(
    CURRICULUM_ROADMAP,
    GRAMMAR_MATRIX,
    FOUNDATION_M0_DATA
  );

  assert.equal(report.ok, true, JSON.stringify(report.issues, null, 2));
  assert.equal(report.summary.totalUnits, 132);
  assert.equal(report.summary.totalCheckpoints, 26);
  assert.equal(report.summary.totalNodes, 158);
  assert.equal(report.summary.totalOfficialGrammarPoints, 286);
  assert.equal(report.summary.totalFoundationGrammarTopics, 12);

  // Verify exact cumulative GF0025-2021 numbers through Level 4
  const l1to4 = report.levelAudits.filter((a) => a.hsk3Band >= 1);
  assert.equal(l1to4.reduce((s, a) => s + a.plannedVocabNew, 0), 3245);
  assert.equal(l1to4.reduce((s, a) => s + a.plannedReadHanziNew, 0), 1200);
  assert.equal(l1to4.reduce((s, a) => s + a.plannedWriteHanziNew, 0), 400);
  assert.equal(l1to4.reduce((s, a) => s + a.plannedSyllablesNew, 0), 724);
  assert.equal(l1to4.reduce((s, a) => s + a.assignedGrammarCount, 0), 286);
});

test('selectSmartLaoshiVocab caps context to maxVocabItems and prioritizes active + weak SRS items', () => {
  const active = [{ hanzi: '你好', pinyin: 'nǐ hǎo', meaningId: 'halo' }];
  const weakSrs = Array.from({ length: 40 }, (_, i) => ({
    hanzi: `词${i}`,
    pinyin: `cí ${i}`,
    meaningId: `kata ${i}`,
    easeFactor: 2.5 - i * 0.02,
    lapsesCount: i === 5 ? 9 : 1,
  }));
  const recent = Array.from({ length: 40 }, (_, i) => ({
    hanzi: `旧${i}`,
    pinyin: `jiù ${i}`,
    meaningId: `lama ${i}`,
  }));

  const selected = selectSmartLaoshiVocab(active, recent, weakSrs, {
    maxVocabItems: 30,
    prioritizeWeakSrsCount: 10,
    recentUnitsLookback: 2,
  });

  assert.equal(selected.length, 30);
  assert.equal(selected[0].hanzi, '你好');
  assert.equal(selected[1].hanzi, '词5'); // highest lapsesCount prioritized
});

test('validateUnitContentV2 checks density, 50/30/20 ratio, and spiral review references', () => {
  const makeEx = (
    idx: number,
    skillDomain: 'listening_speaking' | 'hanzi' | 'grammar',
    isSpiralReview = false
  ) => ({
    id: `ex-${idx}`,
    stage: '3_guided_recognition' as const,
    type: 'audio_choice' as const,
    prompt: 'Tes',
    spokenText: '你好',
    spokenPinyin: 'nǐ hǎo',
    options: [{ label: 'Halo' }, { label: 'Sampai jumpa' }],
    correctIndex: 0,
    mascotHint: 'Hint',
    explanation: 'Exp',
    skillDomain,
    isSpiralReview,
    sourceUnitId: isSpiralReview ? 'm0-u01' : undefined,
  });

  const dummyUnit: UnitDataV2 = {
    unitId: 'hsk3-l1-u01',
    unitCode: 'HSK 3.0 L1 · Unit 1',
    level: 'HSK 3.0 Level 1',
    cefrLevel: 'A1',
    hsk3Band: 1,
    blockId: 'hsk3-l1-b01',
    title: 'Test Unit',
    subtitle: 'Test',
    recommendedMood: 'teacher',
    estimatedMinutes: 20,
    baseXpReward: 60,
    stagesOverview: [],
    canDoObjectives: ['Menyapa'],
    skillWeights: { listenSpeak: 0.5, hanzi: 0.3, grammar: 0.2 },
    grammarPointIds: ['G1-01'],
    syllablesIntroduced: ['ni', 'hao'],
    spiralReviewRatio: 0.2,
    spiralSourceUnitIds: ['m0-u01'],
    sessions: Array.from({ length: 5 }, (_, i) => ({
      sessionId: `s-${i + 1}`,
      order: i + 1,
      kind: 'vocab_a' as const,
      title: `Sesi ${i + 1}`,
      estimatedMinutes: 4,
    })),
    vocabulary: Array.from({ length: 25 }, (_, i) => ({
      id: `v-${i}`,
      hanzi: `字${i}`,
      pinyin: 'zì',
      toneNumbers: [4],
      toneLabel: 'Nada 4',
      meaningId: 'karakter',
      radical: '子',
      phoneticComponent: '宀',
      mnemonic: 'Anak di bawah atap',
      strokes: 6,
      hsk3Band: 1 as const,
      hanziTrack: i < 5 ? ('read_and_write' as const) : ('read_only' as const),
      register: 'neutral' as const,
      pos: 'n',
      collocations: [],
      exampleSentence: { hanzi: '你好', pinyin: 'nǐ hǎo', meaningId: 'halo' },
    })),
    teacherTalk: {
      title: 'Test',
      episodeLabel: 'Ep 1',
      podcastScript: 'Script',
      durationSeconds: 180,
      visualPosterBlocks: [],
    },
    exercises: [
      ...Array.from({ length: 9 }, (_, i) => makeEx(i, 'listening_speaking', i < 2)),
      ...Array.from({ length: 5 }, (_, i) => makeEx(i + 9, 'hanzi', i < 1)),
      ...Array.from({ length: 4 }, (_, i) => makeEx(i + 14, 'grammar', i < 1)),
    ],
    videoImmersion: {
      title: 'Dialog',
      settingLabel: 'Kedai',
      settingDescription: 'Desc',
      partnerName: 'Lina',
      partnerRole: 'Teman',
      durationSeconds: 30,
      dialogue: [],
      checkpoints: [],
    },
  };

  const issues = validateUnitContentV2(dummyUnit, new Set(['m0-u01']));
  assert.equal(issues.length, 0, JSON.stringify(issues, null, 2));
});
