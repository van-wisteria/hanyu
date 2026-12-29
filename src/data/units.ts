import rawUnits from './sampleUnits.json';
import { UnitData, VocabItem } from '../types/app';

export const SAMPLE_UNITS: UnitData[] = rawUnits as UnitData[];

export function getUnitById(unitId: string): UnitData | undefined {
  return SAMPLE_UNITS.find((u) => u.unitId === unitId);
}

export function getAllSampleVocab(): { vocab: VocabItem; unitId: string }[] {
  return SAMPLE_UNITS.flatMap((unit) =>
    unit.vocabulary.map((vocab) => ({ vocab, unitId: unit.unitId }))
  );
}
