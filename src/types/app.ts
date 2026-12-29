export type ActiveTab = 'learn' | 'review' | 'hanzi' | 'profile';

export type PandaMood =
  | 'idle'
  | 'happy'
  | 'sad'
  | 'teacher'
  | 'artist'
  | 'thinking';

export type PinyinMode = 'always_show' | 'tap_to_reveal' | 'hanzi_only';

export type SrsQuality = 0 | 1 | 2 | 3 | 4 | 5;

export interface MascotGreeting {
  id: string;
  hanzi: string;
  pinyin: string;
  meaningId: string;
  culturalNote?: string;
}

export interface MoodDescriptor {
  mood: PandaMood;
  label: string;
  contextLabel: string;
  description: string;
  sampleSpeech: MascotGreeting;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  xp: number;
  hearts: number;
  maxHearts: number;
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  completedNodes: string[];
  completedUnitsCount?: number;
  currentLevelId?: string;
  currentUnitId?: string;
  pinyinMode: PinyinMode;
}

export interface UserStatsPreview {
  hearts: number;
  maxHearts: number;
  xp: number;
  streak: number;
  levelLabel: string;
  pinyinMode: PinyinMode;
}

export interface SrsItem {
  id: string;
  unitId: string;
  hanzi: string;
  pinyin: string;
  meaningId: string;
  radical: string;
  phoneticComponent: string;
  mnemonic: string;
  interval: number; // days
  repetition: number;
  easeFactor: number;
  nextReviewDate: string; // ISO string
  lastReviewedAt: string; // ISO string or ''
}

export interface LearningNodePreview {
  id: string;
  unitCode: string;
  title: string;
  subtitle: string;
  stageCount: number;
  status: 'active' | 'locked';
  recommendedMood: PandaMood;
  stages: string[];
}

export interface HanziPreviewItem {
  hanzi: string;
  pinyin: string;
  toneLabel: string;
  meaningId: string;
  radical: string;
  phoneticComponent: string;
  mnemonic: string;
  strokes: number;
  mastery: 'Baru' | 'Dipelajari' | 'Dikuasai';
}

/* ===========================
 * FASE 3: UNIT & LESSON SCHEMA
 * =========================== */

export interface VocabExampleSentence {
  hanzi: string;
  pinyin: string;
  meaningId: string;
  audioUrl?: string;
}

export interface VocabItem {
  id: string;
  hanzi: string;
  pinyin: string;
  toneNumbers: number[];
  toneLabel: string;
  meaningId: string;
  radical: string;
  phoneticComponent: string;
  mnemonic: string;
  strokes: number;
  audioUrl?: string;
  exampleSentence: VocabExampleSentence;
}

export interface HookHeaderBlock {
  type: 'hook_header';
  headline: string;
  subheadline: string;
  kicker?: string;
}

export interface FormulaBoxBlock {
  type: 'formula_box';
  label?: string;
  formula: string;
  explanation: string;
  examples?: { hanzi: string; pinyin: string; meaningId: string }[];
}

export interface ComicDialogueLine {
  speaker: 'A' | 'B';
  speakerName: string;
  hanzi: string;
  pinyin: string;
  meaningId: string;
}

export interface ComicDialogueBlock {
  type: 'comic_dialogue';
  scenario: string;
  lines: ComicDialogueLine[];
}

export interface CommonPitfallBlock {
  type: 'common_pitfall';
  warningTitle: string;
  wrongExample: string;
  wrongPinyin: string;
  rightExample: string;
  rightPinyin: string;
  correction: string;
}

export type VisualPosterBlock =
  | HookHeaderBlock
  | FormulaBoxBlock
  | ComicDialogueBlock
  | CommonPitfallBlock;

export interface TeacherTalkData {
  title: string;
  episodeLabel: string;
  podcastAudioUrl?: string;
  podcastScript: string;
  durationSeconds: number;
  visualPosterBlocks: VisualPosterBlock[];
}

export interface AudioChoiceExercise {
  id: string;
  stage: '3_guided_recognition' | '4_controlled_production';
  type: 'audio_choice';
  prompt: string;
  spokenText: string; // Chinese text for TTS fallback
  spokenPinyin: string;
  audioUrl?: string;
  options: {
    label: string;
    sublabel?: string;
  }[];
  correctIndex: number;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export interface SentenceBuilderExercise {
  id: string;
  stage: '3_guided_recognition' | '4_controlled_production';
  type: 'sentence_builder';
  prompt: string;
  targetMeaningId: string;
  spokenText: string;
  spokenPinyin: string;
  wordBank: {
    id: string;
    hanzi: string;
    pinyin: string;
    meaningId?: string;
  }[];
  correctOrder: string[]; // array of hanzi in exact order
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export interface ErrorSpottingExercise {
  id: string;
  stage: '3_guided_recognition' | '4_controlled_production';
  type: 'error_spotting';
  prompt: string;
  targetMeaningId: string;
  segments: {
    hanzi: string;
    pinyin: string;
  }[];
  errorSegmentIndex: number;
  correctionOptions: {
    label: string;
    hanziDisplay: string;
    pinyinDisplay?: string;
    isDelete?: boolean;
  }[];
  correctOptionIndex: number;
  correctedSentenceHanzi: string;
  correctedSentencePinyin: string;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export interface CompoundWordExample {
  hanzi: string;
  pinyin: string;
  meaningId: string;
}

export interface HanziBankEntry {
  character: string;
  vocabId: string;
  unitId: string;
  unitCode: string;
  sourceWord: string;
  pinyin: string;
  toneLabel: string;
  meaningId: string;
  radical: string;
  phoneticComponent: string;
  mnemonic: string;
  strokes: number;
  mastery: 'Baru' | 'Dipelajari' | 'Dikuasai';
  compounds: CompoundWordExample[];
  exampleSentence: VocabExampleSentence;
}

export interface HanziStrokePracticeExercise {
  id: string;
  stage: '4_controlled_production';
  type: 'hanzi_stroke_practice';
  prompt: string;
  character: string;
  pinyin: string;
  meaningId: string;
  radical: string;
  phoneticComponent: string;
  mnemonic: string;
  strokes: number;
  mascotHint: string;
  explanation: string;
  vocabId?: string;
}

export type ExerciseType =
  | 'audio_choice'
  | 'sentence_builder'
  | 'error_spotting'
  | 'hanzi_stroke_practice'
  | 'minimal_pair_tone'
  | 'shadowing_drill'
  | 'conversational_turn'
  | 'radical_match';

export type QuizExercise =
  | AudioChoiceExercise
  | SentenceBuilderExercise
  | ErrorSpottingExercise
  | HanziStrokePracticeExercise;

export interface TranscriptWordToken {
  hanzi: string;
  pinyin: string;
  meaningId: string;
}

export interface DialogueSubtitleLine {
  id: string;
  start: number; // seconds
  end: number; // seconds
  speaker: 'A' | 'B';
  speakerName: string;
  speakerRole: string;
  hanzi: string;
  pinyin: string;
  meaningId: string;
  audioUrl?: string;
  mood?: PandaMood;
  tokens: TranscriptWordToken[];
}

export interface VideoCheckpoint {
  id: string;
  pauseAtSeconds: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VideoImmersionData {
  title: string;
  settingLabel: string;
  settingDescription: string;
  partnerName: string;
  partnerRole: string;
  videoUrl?: string;
  durationSeconds: number;
  dialogue: DialogueSubtitleLine[];
  checkpoints: VideoCheckpoint[];
}

export interface UnitData {
  unitId: string;
  unitCode: string;
  level: string;
  title: string;
  subtitle: string;
  recommendedMood: PandaMood;
  estimatedMinutes: number;
  baseXpReward: number;
  stagesOverview: string[];
  vocabulary: VocabItem[];
  teacherTalk: TeacherTalkData;
  exercises: QuizExercise[];
  videoImmersion: VideoImmersionData;
}

export interface QuizAttemptOutcome {
  exerciseId: string;
  isCorrect: boolean;
  vocabId?: string;
  xpEarned: number;
  prompt?: string;
  userAnswer?: string;
  correctAnswer?: string;
  explanation?: string;
  exerciseType?: ExerciseType;
  skillDomain?: 'listening_speaking' | 'hanzi' | 'grammar';
}

export interface UnitCompletionSummary {
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  totalXpEarned: number;
  srsCardsQueued: number;
}

/* ===========================
 * FASE 6: LAOSHI AI CONTEXT
 * =========================== */

export interface MasteredVocabEntry {
  hanzi: string;
  pinyin: string;
  meaningId: string;
}

export interface LastExerciseAttempt {
  attemptId: string;
  exerciseId: string;
  exerciseType: ExerciseType;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
  timestamp: string;
}

export interface LearningContextSnapshot {
  currentLevel: string;
  currentUnitId: string;
  currentUnitTitle: string;
  activeStageLabel: string;
  activeGrammarFormula: string;
  masteredVocabulary: MasteredVocabEntry[];
  lastExerciseAttempt: LastExerciseAttempt | null;
}

export interface LaoshiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  isAutoDiagnosis?: boolean;
}
