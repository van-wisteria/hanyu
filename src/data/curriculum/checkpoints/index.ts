import rawM0Cp01 from './m0-cp-01.json';
import rawM0Cp02 from './m0-cp-02.json';
import { CheckpointAssessmentData } from '../../../types/curriculum';

export const AUTHORED_CHECKPOINTS: CheckpointAssessmentData[] = [
  rawM0Cp01 as CheckpointAssessmentData,
  rawM0Cp02 as CheckpointAssessmentData,
];

const checkpointMap = new Map<string, CheckpointAssessmentData>(
  AUTHORED_CHECKPOINTS.map((cp) => [cp.checkpointId, cp])
);

export function getAuthoredCheckpoint(
  checkpointId: string
): CheckpointAssessmentData | undefined {
  return checkpointMap.get(checkpointId);
}

export function hasAuthoredCheckpoint(checkpointId: string): boolean {
  return checkpointMap.has(checkpointId);
}
