import { CURRICULUM_ROADMAP, getRoadmapUnit } from '../data/curriculum';
import { Hsk3Band, RoadmapUnitNode, UnitProgressRecord } from '../types/curriculum';
import { SkillWeights } from '../types/curriculum';

export const DEFAULT_SKILL_SCORES: SkillWeights = {
  listenSpeak: 0,
  hanzi: 0,
  grammar: 0,
};

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, Math.round(val * 1000) / 1000));
}

function clamp100(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val * 10) / 10));
}

export function createInitialUnitProgress(
  unitId: string,
  userId: string,
  hsk3Band: Hsk3Band,
  nowIso: string = new Date().toISOString()
): UnitProgressRecord {
  return {
    unitId,
    userId,
    hsk3Band,
    status: 'not_started',
    completedSessionIds: [],
    bestAccuracy: 0,
    attemptsCount: 0,
    canDoPassed: false,
    skillScores: { ...DEFAULT_SKILL_SCORES },
    lastStudiedAt: nowIso,
    completedAt: '',
  };
}

/**
 * Pure helper to merge a micro-session completion into a UnitProgressRecord
 * (bounded to 5 sessions per unit matching Firestore rules).
 */
export function markSessionCompleted(
  existing: UnitProgressRecord | undefined,
  unitId: string,
  userId: string,
  hsk3Band: Hsk3Band,
  sessionId: string,
  nowIso: string = new Date().toISOString()
): UnitProgressRecord {
  const base = existing ?? createInitialUnitProgress(unitId, userId, hsk3Band, nowIso);
  const nextSessions = base.completedSessionIds.includes(sessionId)
    ? base.completedSessionIds
    : [...base.completedSessionIds, sessionId].slice(0, 5);

  return {
    ...base,
    unitId,
    userId,
    hsk3Band,
    status: base.status === 'completed' ? 'completed' : 'in_progress',
    completedSessionIds: nextSessions,
    lastStudiedAt: nowIso,
  };
}

/**
 * Pure helper to record unit or checkpoint completion/replay.
 * Keeps `canDoPassed` monotonic (never downgraded once true).
 */
export function recordUnitCompletionProgress(
  existing: UnitProgressRecord | undefined,
  unitId: string,
  userId: string,
  hsk3Band: Hsk3Band,
  accuracyPercent: number = 100,
  skillScores?: Partial<SkillWeights>,
  nowIso: string = new Date().toISOString()
): UnitProgressRecord {
  const base = existing ?? createInitialUnitProgress(unitId, userId, hsk3Band, nowIso);
  const safeAccuracy = clamp100(accuracyPercent);
  const passedNow = safeAccuracy >= 70;
  const mergedSkills: SkillWeights = {
    listenSpeak: clamp01(Math.max(base.skillScores.listenSpeak, skillScores?.listenSpeak ?? (passedNow ? 0.85 : 0.5))),
    hanzi: clamp01(Math.max(base.skillScores.hanzi, skillScores?.hanzi ?? (passedNow ? 0.85 : 0.5))),
    grammar: clamp01(Math.max(base.skillScores.grammar, skillScores?.grammar ?? (passedNow ? 0.85 : 0.5))),
  };

  return {
    ...base,
    unitId,
    userId,
    hsk3Band,
    status: 'completed',
    completedSessionIds:
      base.completedSessionIds.length > 0
        ? base.completedSessionIds.slice(0, 5)
        : ['s1', 's2', 's3', 's4', 's5'],
    bestAccuracy: Math.max(base.bestAccuracy, safeAccuracy),
    attemptsCount: Math.min(10000, base.attemptsCount + 1),
    canDoPassed: base.canDoPassed || passedNow,
    skillScores: mergedSkills,
    lastStudiedAt: nowIso,
    completedAt: base.completedAt || nowIso,
  };
}

/**
 * Migrates legacy `completedNodes` array items into UnitProgressRecord entries
 * without losing existing learner history.
 */
export function mergeLegacyCompletedNodes(
  unitProgressMap: Record<string, UnitProgressRecord>,
  completedNodes: string[],
  userId: string,
  nowIso: string = new Date().toISOString()
): Record<string, UnitProgressRecord> {
  let mutated = false;
  const next = { ...unitProgressMap };

  for (const nodeId of completedNodes) {
    if (!nodeId || next[nodeId]) continue;
    const roadmapUnit = getRoadmapUnit(nodeId);
    const band: Hsk3Band = roadmapUnit?.hsk3Band ?? (nodeId.startsWith('hsk1') ? 1 : 0);
    next[nodeId] = recordUnitCompletionProgress(undefined, nodeId, userId, band, 100, undefined, nowIso);
    mutated = true;
  }

  return mutated ? next : unitProgressMap;
}

/**
 * Computes completed unit counts across all 132+ units cleanly from the
 * scalable unitProgress map (no 100-item array cap).
 */
export function computeLevelCompletionSummary(
  levelId: string,
  unitProgressMap: Record<string, UnitProgressRecord>,
  legacyCompletedNodes: string[] = []
): { completedUnits: number; totalUnits: number; completedCheckpoints: number; totalCheckpoints: number; percent: number } {
  const units = CURRICULUM_ROADMAP.units.filter((u) => u.levelId === levelId);
  const checkpoints = CURRICULUM_ROADMAP.checkpoints.filter((c) => c.levelId === levelId);

  const isDone = (id: string) =>
    unitProgressMap[id]?.status === 'completed' || legacyCompletedNodes.includes(id);

  const completedUnits = units.filter((u) => isDone(u.unitId)).length;
  const completedCheckpoints = checkpoints.filter((c) => isDone(c.checkpointId)).length;
  const totalUnits = units.length;
  const totalCheckpoints = checkpoints.length;
  const percent = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;

  return { completedUnits, totalUnits, completedCheckpoints, totalCheckpoints, percent };
}

export function computeGlobalCompletedUnitsCount(
  unitProgressMap: Record<string, UnitProgressRecord>,
  legacyCompletedNodes: string[] = []
): number {
  const doneIds = new Set<string>();
  for (const [id, rec] of Object.entries(unitProgressMap)) {
    if (rec.status === 'completed') doneIds.add(id);
  }
  for (const id of legacyCompletedNodes) {
    if (id) doneIds.add(id);
  }
  return doneIds.size;
}

/**
 * Resolves whether a RoadmapUnitNode is currently linked to a playable sample unit
 * without authoring the 6 Modul 0 units yet.
 */
export function getLinkedSampleUnitId(node: RoadmapUnitNode): string | null {
  if (node.unitId === 'm0-u01') return 'm0-u01';
  if (node.unitId === 'hsk3-l1-u01') return 'hsk1-u01';
  return null;
}

/**
 * Returns the unit status badge key combining scalable unitProgress + legacy completedNodes.
 */
export function resolveNodeStatus(
  nodeId: string,
  unitProgressMap: Record<string, UnitProgressRecord>,
  legacyCompletedNodes: string[] = []
): 'not_started' | 'in_progress' | 'completed' {
  const rec = unitProgressMap[nodeId];
  if (rec?.status === 'completed' || legacyCompletedNodes.includes(nodeId)) {
    return 'completed';
  }
  if (rec?.status === 'in_progress') {
    return 'in_progress';
  }
  return 'not_started';
}
