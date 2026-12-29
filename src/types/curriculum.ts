import {
  AudioChoiceExercise,
  ErrorSpottingExercise,
  HanziStrokePracticeExercise,
  PandaMood,
  PinyinMode,
  SentenceBuilderExercise,
  SrsItem,
  TeacherTalkData,
  UnitData,
  VideoImmersionData,
  VocabItem,
} from './app';

/* =========================================================
 * HANYU CURRICULUM & DATA ARCHITECTURE v2 (HSK 3.0 × CEFR)
 * Reference standard: GF0025-2021 (Three Stages, Nine Bands)
 * Target scope: Pre-A1 (Modul 0) → CEFR B2 (HSK 3.0 Level 4)
 * ========================================================= */

export type CefrLevel = 'Pre-A1' | 'A1' | 'A2' | 'B1' | 'B2';

export type Hsk3Band = 0 | 1 | 2 | 3 | 4;

export type SkillDomain = 'listening_speaking' | 'hanzi' | 'grammar';

export type HanziTrack = 'read_only' | 'read_and_write';

export type LexicalRegister = 'spoken' | 'neutral' | 'formal';

export type SrsCardType = 'vocab' | 'hanzi_read' | 'hanzi_write' | 'phrase';

export type UnitSessionKind =
  | 'vocab_a'
  | 'vocab_b'
  | 'teacher_talk'
  | 'integrated_practice'
  | 'immersion_roleplay';

export type UnitProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface SkillWeights {
  listenSpeak: number; // default 0.50
  hanzi: number; // default 0.30
  grammar: number; // default 0.20
}

export interface OfficialBandQuota {
  syllablesNew: number;
  syllablesCumulative: number;
  readHanziNew: number;
  readHanziCumulative: number;
  writeHanziNew: number;
  writeHanziCumulative: number;
  vocabNew: number;
  vocabCumulative: number;
  grammarNew: number;
  grammarCumulative: number;
}

export interface CurriculumFrameworkMeta {
  framework: string;
  standardCode: string;
  version: string;
  sourceLanguage: 'id';
  targetLanguage: 'zh-Hans';
  scopeCefr: [CefrLevel, CefrLevel];
  scopeHsk3Bands: [Hsk3Band, Hsk3Band];
  defaultSkillWeights: SkillWeights;
  unitDensityTarget: {
    vocabMin: number;
    vocabMax: number;
    exercisesMin: number;
    exercisesMax: number;
    sessionsPerUnit: number;
    estimatedMinutesMin: number;
    estimatedMinutesMax: number;
    spiralReviewRatioMin: number;
    spiralReviewRatioMax: number;
  };
  totals: {
    levels: number;
    blocks: number;
    units: number;
    checkpoints: number;
    totalNodes: number;
    officialVocabThroughL4: number;
    foundationSurvivalWords: number;
    officialReadHanziThroughL4: number;
    officialWriteHanziThroughL4: number;
    officialSyllablesThroughL4: number;
    officialGrammarThroughL4: number;
    foundationGrammarTopics: number;
  };
}

export interface CurriculumBlockMeta {
  blockId: string;
  levelId: string;
  order: number;
  title: string;
  themeFocus: string;
  unitIds: string[];
  checkpointId: string;
}

export interface CheckpointNodeMeta {
  checkpointId: string;
  levelId: string;
  blockId: string;
  hsk3Band: Hsk3Band;
  cefrLevel: CefrLevel;
  orderInLevel: number;
  title: string;
  isLevelFinalExam: boolean;
  prerequisiteUnitIds: string[];
  canDoSummary: string;
  targetQuestionCount: number;
  includesRoleplayMission: boolean;
  estimatedMinutes: number;
  contentStatus?: 'planned' | 'draft' | 'ready' | 'published';
}

export interface RoadmapUnitNode {
  unitId: string;
  unitCode: string;
  levelId: string;
  blockId: string;
  hsk3Band: Hsk3Band;
  cefrLevel: CefrLevel;
  orderGlobal: number;
  orderInLevel: number;
  title: string;
  subtitle: string;
  themeTag: string;
  recommendedMood: PandaMood;
  defaultPinyinMode: PinyinMode;
  estimatedMinutes: number;
  baseXpReward: number;
  prerequisiteUnitIds: string[];
  spiralSourceUnitIds: string[];
  spiralReviewRatio: number;
  canDoObjectives: string[];
  targetVocabCount: number;
  targetReadHanziCount: number;
  targetWriteHanziCount: number;
  targetSyllablesNew: number;
  targetExerciseCount: number;
  grammarPointIds: string[];
  skillWeights: SkillWeights;
  contentStatus: 'planned' | 'draft' | 'ready' | 'published';
}

export interface CurriculumLevelMeta {
  levelId: string;
  hsk3Band: Hsk3Band;
  cefrLevel: CefrLevel;
  stageLabel: 'Foundation' | 'Elementary' | 'Intermediate';
  title: string;
  subtitle: string;
  defaultPinyinMode: PinyinMode;
  officialQuota: OfficialBandQuota;
  canDoExitCriteria: string[];
  plannedUnitCount: number;
  plannedCheckpointCount: number;
  blocks: CurriculumBlockMeta[];
}

export interface CurriculumRoadmap {
  meta: CurriculumFrameworkMeta;
  levels: CurriculumLevelMeta[];
  units: RoadmapUnitNode[];
  checkpoints: CheckpointNodeMeta[];
}

/* ===========================
 * SYLLABUS REFERENCE INDEXES
 * =========================== */

export interface SyllabusVocabIndexEntry {
  vocabId: string;
  hanzi: string;
  pinyin: string;
  toneNumbers: number[];
  pos: string;
  hsk3Band: Hsk3Band;
  meaningId: string;
  register: LexicalRegister;
  hanziTrack: HanziTrack;
  firstUnitId: string;
}

export type GrammarCategory =
  | 'phonology_prosody'
  | 'orthography_radical'
  | 'sentence_pattern'
  | 'interrogative_negation'
  | 'word_class_modifier'
  | 'measure_number_time'
  | 'aspect_modal'
  | 'complement'
  | 'preposition_location'
  | 'special_construction'
  | 'complex_connector'
  | 'discourse_register'
  | 'synonym_nuance'
  | 'idiom_rhetoric';

export interface SyllabusGrammarIndexEntry {
  grammarId: string; // e.g., G0-01..G0-12 (foundation), G1-01..G4-76 (HSK 3.0 official count = 286)
  hsk3Band: Hsk3Band;
  cefrLevel: CefrLevel;
  isFoundation: boolean;
  pattern: string;
  titleId: string;
  category: GrammarCategory;
  idContrastNote: string;
  assignedUnitId: string;
}

export interface GrammarMatrixFile {
  meta: {
    standardCode: string;
    totalOfficialPoints: number;
    totalFoundationTopics: number;
    countsByBand: Record<'0' | '1' | '2' | '3' | '4', number>;
  };
  points: SyllabusGrammarIndexEntry[];
}

export type HanziStructureType =
  | 'single'
  | 'left_right'
  | 'top_bottom'
  | 'left_mid_right'
  | 'top_mid_bottom'
  | 'semi_enclosed'
  | 'full_enclosed';

export interface SyllabusHanziIndexEntry {
  char: string;
  pinyin: string;
  hsk3Band: Hsk3Band;
  hanziTrack: HanziTrack;
  radical: string;
  phoneticComponent: string;
  strokeCount: number;
  structureType: HanziStructureType;
  introducedUnitId: string;
}

export interface FoundationRadicalEntry {
  id: string;
  radical: string;
  variantForms: string[];
  pinyin: string;
  nameId: string;
  semanticCueId: string;
  strokeCount: number;
  mnemonicId: string;
  sampleChars: { char: string; pinyin: string; meaningId: string }[];
}

export interface FoundationStrokeEntry {
  id: string;
  nameZh: string;
  namePinyin: string;
  nameId: string;
  directionHint: string;
  sampleChar: string;
}

export interface FoundationStrokeOrderRule {
  order: number;
  titleId: string;
  explanationId: string;
  sampleChar: string;
}

export interface PhoneticContrastGroup {
  id: string;
  unitId: string;
  titleId: string;
  type: 'initial_contrast' | 'final_vowel' | 'tone_sandhi';
  sounds: string[];
  indonesianBridgeTip: string;
  minimalPairs: {
    a: { syllable: string; hanzi: string; meaningId: string };
    b: { syllable: string; hanzi: string; meaningId: string };
  }[];
}

export interface FoundationReferenceData {
  meta: {
    moduleId: 'M0';
    cefrLevel: 'Pre-A1';
    totalBasicStrokes: number;
    totalStrokeOrderRules: number;
    totalCoreRadicals: number;
    totalPhoneticContrastGroups: number;
  };
  basicStrokes: FoundationStrokeEntry[];
  strokeOrderRules: FoundationStrokeOrderRule[];
  coreRadicals: FoundationRadicalEntry[];
  phoneticContrasts: PhoneticContrastGroup[];
}

/* ======================================
 * DEEP UNIT CONTENT SCHEMA v2 (BACKWARD
 * COMPATIBLE WITH EXISTING UnitData)
 * ====================================== */

export interface UnitSessionPlan {
  sessionId: string;
  order: number;
  kind: UnitSessionKind;
  title: string;
  estimatedMinutes: number;
  vocabIds?: string[];
  exerciseIds?: string[];
  includesTeacherTalk?: boolean;
  includesImmersion?: boolean;
  includesRoleplay?: boolean;
}

export interface VocabItemV2 extends VocabItem {
  hsk3Band: Hsk3Band;
  hanziTrack: HanziTrack;
  register: LexicalRegister;
  pos: string;
  collocations: { hanzi: string; pinyin: string; meaningId: string }[];
  commonMistakeNoteId?: string;
}

export interface TaggedExerciseMeta {
  skillDomain: SkillDomain;
  isSpiralReview?: boolean;
  sourceUnitId?: string;
  grammarId?: string;
}

export interface MinimalPairToneExercise extends TaggedExerciseMeta {
  id: string;
  stage: '3_guided_recognition' | '4_controlled_production';
  type: 'minimal_pair_tone';
  prompt: string;
  spokenText: string;
  spokenPinyin: string;
  audioUrl?: string;
  contrastLabel: string; // e.g., "zh vs z" or "Nada 1 vs Nada 3"
  pairOptions: [
    { hanzi: string; pinyin: string; meaningId: string },
    { hanzi: string; pinyin: string; meaningId: string },
  ];
  correctIndex: 0 | 1;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export interface ShadowingDrillExercise extends TaggedExerciseMeta {
  id: string;
  stage: '4_controlled_production';
  type: 'shadowing_drill';
  prompt: string;
  targetHanzi: string;
  targetPinyin: string;
  meaningId: string;
  audioUrl?: string;
  prosodyFocus: string; // e.g., "Jeda setelah subjek + nada netral ringan"
  stressTokens: string[];
  recommendedSpeed: 0.75 | 1.0;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export interface ConversationalTurnExercise extends TaggedExerciseMeta {
  id: string;
  stage: '4_controlled_production';
  type: 'conversational_turn';
  prompt: string;
  scenarioContext: string;
  register: LexicalRegister;
  interlocutorName: string;
  interlocutorLine: {
    hanzi: string;
    pinyin: string;
    meaningId: string;
    audioUrl?: string;
  };
  responseOptions: {
    hanzi: string;
    pinyin: string;
    meaningId: string;
    appropriatenessNote: string;
  }[];
  correctIndex: number;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export interface RadicalMatchExercise extends TaggedExerciseMeta {
  id: string;
  stage: '3_guided_recognition' | '4_controlled_production';
  type: 'radical_match';
  prompt: string;
  targetChar: string;
  pinyin: string;
  meaningId: string;
  options: {
    radical: string;
    label: string;
    cue: string;
  }[];
  correctIndex: number;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export type QuizExerciseV2 =
  | (AudioChoiceExercise & TaggedExerciseMeta)
  | (SentenceBuilderExercise & TaggedExerciseMeta)
  | (ErrorSpottingExercise & TaggedExerciseMeta)
  | (HanziStrokePracticeExercise & TaggedExerciseMeta)
  | MinimalPairToneExercise
  | ShadowingDrillExercise
  | ConversationalTurnExercise
  | RadicalMatchExercise;

export interface RoleplayScenarioData {
  scenarioId: string;
  title: string;
  settingLabel: string;
  userRole: string;
  laoshiRole: string;
  communicativeGoal: string;
  register: LexicalRegister;
  targetVocabIds: string[];
  targetGrammarIds: string[];
  starterPrompt: {
    hanzi: string;
    pinyin: string;
    meaningId: string;
  };
  suggestedOpeners: string[];
  canDoPassCriteria: string[];
  targetTurns: number;
}

export interface VideoImmersionDataV2 extends VideoImmersionData {
  roleplayScenario?: RoleplayScenarioData;
}

export interface UnitDataV2 extends Omit<UnitData, 'vocabulary' | 'exercises' | 'videoImmersion'> {
  cefrLevel: CefrLevel;
  hsk3Band: Hsk3Band;
  blockId: string;
  canDoObjectives: string[];
  skillWeights: SkillWeights;
  grammarPointIds: string[];
  syllablesIntroduced: string[];
  spiralReviewRatio: number;
  spiralSourceUnitIds: string[];
  sessions: UnitSessionPlan[];
  vocabulary: VocabItemV2[];
  teacherTalk: TeacherTalkData;
  exercises: QuizExerciseV2[];
  videoImmersion: VideoImmersionDataV2;
}

export interface CheckpointAssessmentData {
  checkpointId: string;
  levelId: string;
  blockId: string;
  hsk3Band: Hsk3Band;
  cefrLevel: CefrLevel;
  title: string;
  isLevelFinalExam: boolean;
  sourceUnitIds: string[];
  passAccuracyPercent: number;
  exercises: QuizExerciseV2[];
  roleplayMission: RoleplayScenarioData;
}

/* ======================================
 * SCALABLE PERSISTENCE & CONTEXT MODELS
 * (Firestore sub-collection design v2)
 * ====================================== */

export interface UnitProgressRecord {
  unitId: string;
  userId: string;
  hsk3Band: Hsk3Band;
  status: UnitProgressStatus;
  completedSessionIds: string[]; // max 5
  bestAccuracy: number; // 0..100
  attemptsCount: number;
  canDoPassed: boolean;
  skillScores: SkillWeights; // rolling mastery 0..1 per domain
  lastStudiedAt: string; // ISO string
  completedAt: string; // ISO string or ''
}

export interface SrsItemV2 extends SrsItem {
  cardType: SrsCardType;
  hsk3Band: Hsk3Band;
  lapsesCount: number;
}

export interface SmartLaoshiContextOptions {
  maxVocabItems: number; // keep <= 60 to match server LAOSHI_LIMITS
  prioritizeWeakSrsCount: number;
  recentUnitsLookback: number;
}

/* ===========================
 * VALIDATION REPORT TYPES
 * =========================== */

export type ValidationSeverity = 'error' | 'warning';

export interface CurriculumValidationIssue {
  severity: ValidationSeverity;
  code: string;
  message: string;
  entityId?: string;
}

export interface LevelQuotaAudit {
  levelId: string;
  hsk3Band: Hsk3Band;
  cefrLevel: CefrLevel;
  unitCount: number;
  checkpointCount: number;
  plannedVocabNew: number;
  officialVocabNew: number;
  plannedReadHanziNew: number;
  officialReadHanziNew: number;
  plannedWriteHanziNew: number;
  officialWriteHanziNew: number;
  plannedSyllablesNew: number;
  officialSyllablesNew: number;
  assignedGrammarCount: number;
  officialGrammarNew: number;
}

export interface CurriculumValidationReport {
  ok: boolean;
  summary: {
    totalUnits: number;
    totalCheckpoints: number;
    totalNodes: number;
    totalOfficialGrammarPoints: number;
    totalFoundationGrammarTopics: number;
    errorCount: number;
    warningCount: number;
  };
  levelAudits: LevelQuotaAudit[];
  issues: CurriculumValidationIssue[];
}
