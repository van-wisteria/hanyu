import rawRoadmap from './roadmap.json';
import rawGrammarMatrix from './grammarMatrix.json';
import rawFoundationM0 from './foundationM0.json';
import {
  CheckpointNodeMeta,
  CurriculumLevelMeta,
  CurriculumRoadmap,
  FoundationReferenceData,
  GrammarMatrixFile,
  Hsk3Band,
  RoadmapUnitNode,
  SmartLaoshiContextOptions,
  SrsItemV2,
  SyllabusGrammarIndexEntry,
} from '../../types/curriculum';
import { MasteredVocabEntry } from '../../types/app';

export const CURRICULUM_ROADMAP: CurriculumRoadmap = rawRoadmap as CurriculumRoadmap;

export const GRAMMAR_MATRIX: GrammarMatrixFile = rawGrammarMatrix as GrammarMatrixFile;

export const FOUNDATION_M0_DATA: FoundationReferenceData =
  rawFoundationM0 as FoundationReferenceData;

export const DEFAULT_LAOSHI_CONTEXT_OPTIONS: SmartLaoshiContextOptions = {
  maxVocabItems: 60,
  prioritizeWeakSrsCount: 25,
  recentUnitsLookback: 2,
};

export function getLevelMeta(levelId: string): CurriculumLevelMeta | undefined {
  return CURRICULUM_ROADMAP.levels.find((lvl) => lvl.levelId === levelId);
}

export function getRoadmapUnit(unitId: string): RoadmapUnitNode | undefined {
  return CURRICULUM_ROADMAP.units.find((unit) => unit.unitId === unitId);
}

export function getUnitsByBand(band: Hsk3Band): RoadmapUnitNode[] {
  return CURRICULUM_ROADMAP.units.filter((unit) => unit.hsk3Band === band);
}

export function getCheckpointsByBand(band: Hsk3Band): CheckpointNodeMeta[] {
  return CURRICULUM_ROADMAP.checkpoints.filter((cp) => cp.hsk3Band === band);
}

export function getGrammarPointsByUnit(unitId: string): SyllabusGrammarIndexEntry[] {
  return GRAMMAR_MATRIX.points.filter((pt) => pt.assignedUnitId === unitId);
}

export function getGrammarPointById(grammarId: string): SyllabusGrammarIndexEntry | undefined {
  return GRAMMAR_MATRIX.points.find((pt) => pt.grammarId === grammarId);
}

/**
 * Selects a bounded, high-relevance slice of mastered vocabulary (<= 60 entries)
 * for Laoshi AI context injection once learners progress past 100–3,245 words.
 */
export function selectSmartLaoshiVocab(
  activeUnitVocab: MasteredVocabEntry[],
  recentUnitVocab: MasteredVocabEntry[],
  srsPool: Pick<SrsItemV2, 'hanzi' | 'pinyin' | 'meaningId' | 'easeFactor' | 'lapsesCount'>[],
  options: SmartLaoshiContextOptions = DEFAULT_LAOSHI_CONTEXT_OPTIONS
): MasteredVocabEntry[] {
  const result = new Map<string, MasteredVocabEntry>();
  const add = (entry: MasteredVocabEntry) => {
    if (!entry.hanzi || result.size >= options.maxVocabItems) return;
    if (!result.has(entry.hanzi)) {
      result.set(entry.hanzi, entry);
    }
  };

  // 1. Active unit vocabulary has highest priority
  for (const v of activeUnitVocab) add(v);

  // 2. Weakest SRS items (most lapses, lowest easeFactor)
  const sortedWeak = [...srsPool]
    .sort((a, b) => {
      if (b.lapsesCount !== a.lapsesCount) return b.lapsesCount - a.lapsesCount;
      return a.easeFactor - b.easeFactor;
    })
    .slice(0, options.prioritizeWeakSrsCount);
  for (const s of sortedWeak) {
    add({ hanzi: s.hanzi, pinyin: s.pinyin, meaningId: s.meaningId });
  }

  // 3. Recent completed unit vocabulary for spiral cohesion
  for (const r of recentUnitVocab) add(r);

  return Array.from(result.values());
}
