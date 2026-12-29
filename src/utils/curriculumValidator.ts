import {
  CurriculumRoadmap,
  CurriculumValidationIssue,
  CurriculumValidationReport,
  FoundationReferenceData,
  GrammarMatrixFile,
  LevelQuotaAudit,
  UnitDataV2,
} from '../types/curriculum';

const EPSILON = 0.001;

/**
 * Audits the entire HSK 3.0 × CEFR curriculum roadmap against official GF0025-2021
 * quotas, unit density targets, DAG prerequisites (no cycles), spiral references,
 * grammar assignments, and 50/30/20 skill weights.
 */
export function validateCurriculumRoadmap(
  roadmap: CurriculumRoadmap,
  grammarMatrix: GrammarMatrixFile,
  foundation?: FoundationReferenceData
): CurriculumValidationReport {
  const issues: CurriculumValidationIssue[] = [];
  const push = (issue: CurriculumValidationIssue) => issues.push(issue);

  const unitMap = new Map(roadmap.units.map((u) => [u.unitId, u]));
  const grammarMap = new Map(grammarMatrix.points.map((g) => [g.grammarId, g]));
  const checkpointIds = new Set<string>();

  // 1. Check duplicate unit IDs & skill weights / density
  const seenUnitIds = new Set<string>();
  for (const unit of roadmap.units) {
    if (seenUnitIds.has(unit.unitId)) {
      push({
        severity: 'error',
        code: 'DUPLICATE_UNIT_ID',
        message: `ID unit duplikat: ${unit.unitId}`,
        entityId: unit.unitId,
      });
    }
    seenUnitIds.add(unit.unitId);

    const wSum =
      unit.skillWeights.listenSpeak +
      unit.skillWeights.hanzi +
      unit.skillWeights.grammar;
    if (Math.abs(wSum - 1.0) > EPSILON) {
      push({
        severity: 'error',
        code: 'INVALID_SKILL_WEIGHTS',
        message: `Jumlah bobot keterampilan pada ${unit.unitId} harus 1.0 (saat ini ${wSum.toFixed(2)})`,
        entityId: unit.unitId,
      });
    }

    if (unit.hsk3Band >= 1) {
      if (
        unit.targetVocabCount < roadmap.meta.unitDensityTarget.vocabMin ||
        unit.targetVocabCount > roadmap.meta.unitDensityTarget.vocabMax
      ) {
        push({
          severity: 'error',
          code: 'VOCAB_DENSITY_OUT_OF_RANGE',
          message: `Unit ${unit.unitId} memiliki target ${unit.targetVocabCount} kosakata (target ${roadmap.meta.unitDensityTarget.vocabMin}–${roadmap.meta.unitDensityTarget.vocabMax})`,
          entityId: unit.unitId,
        });
      }
    }

    if (
      unit.targetExerciseCount < roadmap.meta.unitDensityTarget.exercisesMin ||
      unit.targetExerciseCount > roadmap.meta.unitDensityTarget.exercisesMax
    ) {
      push({
        severity: 'error',
        code: 'EXERCISE_DENSITY_OUT_OF_RANGE',
        message: `Unit ${unit.unitId} memiliki target ${unit.targetExerciseCount} soal (target ${roadmap.meta.unitDensityTarget.exercisesMin}–${roadmap.meta.unitDensityTarget.exercisesMax})`,
        entityId: unit.unitId,
      });
    }

    if (unit.canDoObjectives.length === 0) {
      push({
        severity: 'error',
        code: 'MISSING_CANDO_OBJECTIVES',
        message: `Unit ${unit.unitId} belum memiliki tujuan CEFR Can-Do.`,
        entityId: unit.unitId,
      });
    }

    // Prerequisites must exist and strictly precede chronologically
    for (const prereqId of unit.prerequisiteUnitIds) {
      const prereq = unitMap.get(prereqId);
      if (!prereq) {
        push({
          severity: 'error',
          code: 'MISSING_PREREQUISITE',
          message: `Prasyarat ${prereqId} pada ${unit.unitId} tidak ditemukan.`,
          entityId: unit.unitId,
        });
      } else if (prereq.orderGlobal >= unit.orderGlobal) {
        push({
          severity: 'error',
          code: 'INVALID_PREREQUISITE_ORDER',
          message: `Prasyarat ${prereqId} pada ${unit.unitId} bukan unit sebelumnya.`,
          entityId: unit.unitId,
        });
      }
    }

    // Spiral sources must exist and strictly precede
    for (const spiralId of unit.spiralSourceUnitIds) {
      const src = unitMap.get(spiralId);
      if (!src) {
        push({
          severity: 'error',
          code: 'MISSING_SPIRAL_SOURCE',
          message: `Sumber spiral ${spiralId} pada ${unit.unitId} tidak ditemukan.`,
          entityId: unit.unitId,
        });
      } else if (src.orderGlobal >= unit.orderGlobal) {
        push({
          severity: 'error',
          code: 'INVALID_SPIRAL_ORDER',
          message: `Sumber spiral ${spiralId} pada ${unit.unitId} bukan unit sebelumnya.`,
          entityId: unit.unitId,
        });
      }
    }

    // Grammar references must exist and match unit assignment
    for (const gId of unit.grammarPointIds) {
      const g = grammarMap.get(gId);
      if (!g) {
        push({
          severity: 'error',
          code: 'MISSING_GRAMMAR_ID',
          message: `Kode tata bahasa ${gId} pada ${unit.unitId} tidak ditemukan.`,
          entityId: unit.unitId,
        });
      } else if (g.assignedUnitId !== unit.unitId) {
        push({
          severity: 'error',
          code: 'GRAMMAR_ASSIGNMENT_MISMATCH',
          message: `Tata bahasa ${gId} tercatat milik ${g.assignedUnitId}, bukan ${unit.unitId}.`,
          entityId: unit.unitId,
        });
      }
    }
  }

  // 2. Check grammar matrix duplicates & orphan entries
  const seenGrammarIds = new Set<string>();
  const referencedGrammar = new Set(roadmap.units.flatMap((u) => u.grammarPointIds));
  for (const pt of grammarMatrix.points) {
    if (seenGrammarIds.has(pt.grammarId)) {
      push({
        severity: 'error',
        code: 'DUPLICATE_GRAMMAR_ID',
        message: `ID tata bahasa duplikat: ${pt.grammarId}`,
        entityId: pt.grammarId,
      });
    }
    seenGrammarIds.add(pt.grammarId);

    if (!unitMap.has(pt.assignedUnitId)) {
      push({
        severity: 'error',
        code: 'ORPHAN_GRAMMAR_UNIT',
        message: `Tata bahasa ${pt.grammarId} merujuk unit yang tidak ada: ${pt.assignedUnitId}`,
        entityId: pt.grammarId,
      });
    }
    if (!referencedGrammar.has(pt.grammarId)) {
      push({
        severity: 'error',
        code: 'UNASSIGNED_GRAMMAR_POINT',
        message: `Tata bahasa ${pt.grammarId} belum dicantumkan di unit mana pun.`,
        entityId: pt.grammarId,
      });
    }
  }

  // 3. Check checkpoints
  for (const cp of roadmap.checkpoints) {
    if (checkpointIds.has(cp.checkpointId)) {
      push({
        severity: 'error',
        code: 'DUPLICATE_CHECKPOINT_ID',
        message: `ID checkpoint duplikat: ${cp.checkpointId}`,
        entityId: cp.checkpointId,
      });
    }
    checkpointIds.add(cp.checkpointId);

    for (const reqId of cp.prerequisiteUnitIds) {
      if (!unitMap.has(reqId)) {
        push({
          severity: 'error',
          code: 'MISSING_CHECKPOINT_UNIT',
          message: `Checkpoint ${cp.checkpointId} merujuk unit hilang: ${reqId}`,
          entityId: cp.checkpointId,
        });
      }
    }
  }

  // 4. Audit DAG cycles via DFS
  const visitState = new Map<string, 1 | 2>(); // 1=visiting, 2=done
  const hasCycle = (unitId: string): boolean => {
    const state = visitState.get(unitId);
    if (state === 1) return true;
    if (state === 2) return false;
    visitState.set(unitId, 1);
    const node = unitMap.get(unitId);
    if (node) {
      for (const prereq of node.prerequisiteUnitIds) {
        if (hasCycle(prereq)) return true;
      }
    }
    visitState.set(unitId, 2);
    return false;
  };
  for (const unit of roadmap.units) {
    if (hasCycle(unit.unitId)) {
      push({
        severity: 'error',
        code: 'CIRCULAR_PREREQUISITE',
        message: `Terdeteksi prasyarat memutar (cycle) pada ${unit.unitId}`,
        entityId: unit.unitId,
      });
      break;
    }
  }

  // 5. Audit official GF0025-2021 quotas per level
  const levelAudits: LevelQuotaAudit[] = [];
  for (const lvl of roadmap.levels) {
    const lvlUnits = roadmap.units.filter((u) => u.levelId === lvl.levelId);
    const lvlCps = roadmap.checkpoints.filter((cp) => cp.levelId === lvl.levelId);

    const plannedVocabNew = lvlUnits.reduce((acc, u) => acc + u.targetVocabCount, 0);
    const plannedReadHanziNew = lvlUnits.reduce((acc, u) => acc + u.targetReadHanziCount, 0);
    const plannedWriteHanziNew = lvlUnits.reduce((acc, u) => acc + u.targetWriteHanziCount, 0);
    const plannedSyllablesNew = lvlUnits.reduce((acc, u) => acc + u.targetSyllablesNew, 0);
    const assignedGrammarCount = lvlUnits.reduce((acc, u) => acc + u.grammarPointIds.length, 0);

    levelAudits.push({
      levelId: lvl.levelId,
      hsk3Band: lvl.hsk3Band,
      cefrLevel: lvl.cefrLevel,
      unitCount: lvlUnits.length,
      checkpointCount: lvlCps.length,
      plannedVocabNew,
      officialVocabNew: lvl.officialQuota.vocabNew,
      plannedReadHanziNew,
      officialReadHanziNew: lvl.officialQuota.readHanziNew,
      plannedWriteHanziNew,
      officialWriteHanziNew: lvl.officialQuota.writeHanziNew,
      plannedSyllablesNew,
      officialSyllablesNew: lvl.officialQuota.syllablesNew,
      assignedGrammarCount,
      officialGrammarNew: lvl.officialQuota.grammarNew,
    });

    if (lvl.hsk3Band >= 1) {
      if (plannedVocabNew !== lvl.officialQuota.vocabNew) {
        push({
          severity: 'error',
          code: 'QUOTA_VOCAB_MISMATCH',
          message: `${lvl.levelId}: total kosakata ${plannedVocabNew} !== kuota resmi ${lvl.officialQuota.vocabNew}`,
          entityId: lvl.levelId,
        });
      }
      if (plannedReadHanziNew !== lvl.officialQuota.readHanziNew) {
        push({
          severity: 'error',
          code: 'QUOTA_READ_HANZI_MISMATCH',
          message: `${lvl.levelId}: total Hanzi baca ${plannedReadHanziNew} !== kuota resmi ${lvl.officialQuota.readHanziNew}`,
          entityId: lvl.levelId,
        });
      }
      if (plannedWriteHanziNew !== lvl.officialQuota.writeHanziNew) {
        push({
          severity: 'error',
          code: 'QUOTA_WRITE_HANZI_MISMATCH',
          message: `${lvl.levelId}: total Hanzi tulis ${plannedWriteHanziNew} !== kuota resmi ${lvl.officialQuota.writeHanziNew}`,
          entityId: lvl.levelId,
        });
      }
      if (plannedSyllablesNew !== lvl.officialQuota.syllablesNew) {
        push({
          severity: 'error',
          code: 'QUOTA_SYLLABLE_MISMATCH',
          message: `${lvl.levelId}: total suku kata ${plannedSyllablesNew} !== kuota resmi ${lvl.officialQuota.syllablesNew}`,
          entityId: lvl.levelId,
        });
      }
      if (assignedGrammarCount !== lvl.officialQuota.grammarNew) {
        push({
          severity: 'error',
          code: 'QUOTA_GRAMMAR_MISMATCH',
          message: `${lvl.levelId}: total tata bahasa ${assignedGrammarCount} !== kuota resmi ${lvl.officialQuota.grammarNew}`,
          entityId: lvl.levelId,
        });
      }
    }
  }

  // 6. Optional foundation reference audit (Modul 0)
  if (foundation) {
    if (foundation.basicStrokes.length !== 8) {
      push({
        severity: 'error',
        code: 'FOUNDATION_STROKE_COUNT',
        message: `Modul 0 wajib memuat 8 goresan dasar (ditemukan ${foundation.basicStrokes.length}).`,
        entityId: 'M0',
      });
    }
    if (foundation.strokeOrderRules.length !== 7) {
      push({
        severity: 'error',
        code: 'FOUNDATION_ORDER_RULE_COUNT',
        message: `Modul 0 wajib memuat 7 aturan urutan goresan (ditemukan ${foundation.strokeOrderRules.length}).`,
        entityId: 'M0',
      });
    }
    if (foundation.coreRadicals.length !== 24) {
      push({
        severity: 'error',
        code: 'FOUNDATION_RADICAL_COUNT',
        message: `Modul 0 wajib memuat 24 radikal inti (ditemukan ${foundation.coreRadicals.length}).`,
        entityId: 'M0',
      });
    }
    for (const pc of foundation.phoneticContrasts) {
      if (!unitMap.has(pc.unitId)) {
        push({
          severity: 'error',
          code: 'INVALID_PHONETIC_UNIT',
          message: `Kelompok fonetik ${pc.id} merujuk unit yang tidak ada: ${pc.unitId}`,
          entityId: pc.id,
        });
      }
    }
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  return {
    ok: errorCount === 0,
    summary: {
      totalUnits: roadmap.units.length,
      totalCheckpoints: roadmap.checkpoints.length,
      totalNodes: roadmap.units.length + roadmap.checkpoints.length,
      totalOfficialGrammarPoints: grammarMatrix.points.filter((p) => !p.isFoundation).length,
      totalFoundationGrammarTopics: grammarMatrix.points.filter((p) => p.isFoundation).length,
      errorCount,
      warningCount,
    },
    levelAudits,
    issues,
  };
}

/**
 * Deep validator for authored UnitDataV2 payloads produced during Phase 7B batches.
 * Enforces 20-30 vocab, 15-20 exercises, 50/30/20 skill ratio tolerance, 5 sessions,
 * and minimum 20% spiral review tagging (when earlier units exist).
 */
export function validateUnitContentV2(
  unit: UnitDataV2,
  earlierUnitIds: Set<string> = new Set()
): CurriculumValidationIssue[] {
  const issues: CurriculumValidationIssue[] = [];

  if (unit.hsk3Band >= 1 && (unit.vocabulary.length < 20 || unit.vocabulary.length > 30)) {
    issues.push({
      severity: 'error',
      code: 'UNIT_VOCAB_COUNT',
      message: `${unit.unitId}: jumlah kosakata ${unit.vocabulary.length} di luar target 20–30.`,
      entityId: unit.unitId,
    });
  }

  if (unit.exercises.length < 15 || unit.exercises.length > 20) {
    issues.push({
      severity: 'error',
      code: 'UNIT_EXERCISE_COUNT',
      message: `${unit.unitId}: jumlah soal ${unit.exercises.length} di luar target 15–20.`,
      entityId: unit.unitId,
    });
  }

  if (unit.sessions.length !== 5) {
    issues.push({
      severity: 'warning',
      code: 'UNIT_SESSION_COUNT',
      message: `${unit.unitId}: disarankan tepat 5 sesi belajar mikro (saat ini ${unit.sessions.length}).`,
      entityId: unit.unitId,
    });
  }

  if (unit.exercises.length > 0) {
    const counts = { listening_speaking: 0, hanzi: 0, grammar: 0 };
    let spiralCount = 0;

    for (const ex of unit.exercises) {
      counts[ex.skillDomain]++;
      if (ex.isSpiralReview) {
        spiralCount++;
        if (ex.sourceUnitId && earlierUnitIds.size > 0 && !earlierUnitIds.has(ex.sourceUnitId)) {
          issues.push({
            severity: 'error',
            code: 'INVALID_SPIRAL_SOURCE_UNIT',
            message: `Soal ${ex.id} merujuk sourceUnitId spiral ${ex.sourceUnitId} yang belum dipelajari.`,
            entityId: ex.id,
          });
        }
      }
    }

    const total = unit.exercises.length;
    const lsRatio = counts.listening_speaking / total;
    const hzRatio = counts.hanzi / total;
    const grRatio = counts.grammar / total;

    // Allow ±10% flexibility for integer rounding on 15–20 questions
    if (lsRatio < 0.4 || lsRatio > 0.6) {
      issues.push({
        severity: 'warning',
        code: 'SKILL_RATIO_LISTEN_SPEAK',
        message: `${unit.unitId}: proporsi Bicara & Dengar ${(lsRatio * 100).toFixed(0)}% (target ~50%).`,
        entityId: unit.unitId,
      });
    }
    if (hzRatio < 0.2 || hzRatio > 0.4) {
      issues.push({
        severity: 'warning',
        code: 'SKILL_RATIO_HANZI',
        message: `${unit.unitId}: proporsi Hanzi ${(hzRatio * 100).toFixed(0)}% (target ~30%).`,
        entityId: unit.unitId,
      });
    }
    if (grRatio < 0.1 || grRatio > 0.3) {
      issues.push({
        severity: 'warning',
        code: 'SKILL_RATIO_GRAMMAR',
        message: `${unit.unitId}: proporsi Tata Bahasa ${(grRatio * 100).toFixed(0)}% (target ~20%).`,
        entityId: unit.unitId,
      });
    }

    if (earlierUnitIds.size > 0 && spiralCount / total < 0.18) {
      issues.push({
        severity: 'warning',
        code: 'LOW_SPIRAL_REVIEW_RATIO',
        message: `${unit.unitId}: rasio ulasan spiral ${((spiralCount / total) * 100).toFixed(0)}% (<20%).`,
        entityId: unit.unitId,
      });
    }
  }

  return issues;
}
