import rawM0U01 from './m0-u01.json';
import rawM0U02 from './m0-u02.json';
import rawM0U03 from './m0-u03.json';
import rawM0U04 from './m0-u04.json';
import rawM0U05 from './m0-u05.json';
import rawM0U06 from './m0-u06.json';
import rawHsk3L1U01 from './hsk3-l1-u01.json';
import rawHsk3L1U02 from './hsk3-l1-u02.json';
import { UnitDataV2 } from '../../../types/curriculum';

export const AUTHORED_UNITS_V2: UnitDataV2[] = [
  rawM0U01 as UnitDataV2,
  rawM0U02 as UnitDataV2,
  rawM0U03 as UnitDataV2,
  rawM0U04 as UnitDataV2,
  rawM0U05 as UnitDataV2,
  rawM0U06 as UnitDataV2,
  rawHsk3L1U01 as UnitDataV2,
  rawHsk3L1U02 as UnitDataV2,
];

const authoredMap = new Map<string, UnitDataV2>(
  AUTHORED_UNITS_V2.map((unit) => [unit.unitId, unit])
);

export function getAuthoredUnitV2(unitId: string): UnitDataV2 | undefined {
  return authoredMap.get(unitId);
}

export function hasAuthoredUnitV2(unitId: string): boolean {
  return authoredMap.has(unitId);
}
