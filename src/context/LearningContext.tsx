import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { SAMPLE_UNITS } from '../data/units';
import {
  LastExerciseAttempt,
  LearningContextSnapshot,
  MasteredVocabEntry,
  UnitData,
} from '../types/app';
import { UnitDataV2 } from '../types/curriculum';
import { useUserData } from './UserDataContext';

interface LearningContextValue {
  snapshot: LearningContextSnapshot;
  isLaoshiOpen: boolean;
  hasUnreadMistake: boolean;
  openLaoshiChat: () => void;
  closeLaoshiChat: () => void;
  setActiveUnitContext: (unit: UnitData | UnitDataV2 | null, stageLabel?: string) => void;
  setActiveStageLabel: (stageLabel: string) => void;
  recordExerciseAttempt: (attempt: Omit<LastExerciseAttempt, 'attemptId' | 'timestamp'>) => void;
  clearUnreadMistake: () => void;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function extractUnitGrammarFormula(unit: UnitData | UnitDataV2): string {
  const formulaBlock = unit.teacherTalk.visualPosterBlocks.find(
    (block) => block.type === 'formula_box'
  );
  if (formulaBlock && formulaBlock.type === 'formula_box') {
    return `${formulaBlock.formula} (${formulaBlock.explanation})`;
  }
  return unit.teacherTalk.title;
}

export const LearningProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { profile, srsItems } = useUserData();

  const defaultUnit = useMemo(() => {
    if (profile.completedNodes.includes('m0-u01')) {
      return SAMPLE_UNITS.find((u) => u.unitId === 'hsk1-u01') ?? SAMPLE_UNITS[0];
    }
    return SAMPLE_UNITS[0];
  }, [profile.completedNodes]);

  const [activeUnit, setActiveUnit] = useState<UnitData | UnitDataV2 | null>(null);
  const [activeStageLabel, setActiveStageLabel] = useState<string>(
    'Peta Belajar Utama'
  );
  const [lastExerciseAttempt, setLastExerciseAttempt] =
    useState<LastExerciseAttempt | null>(null);
  const [isLaoshiOpen, setIsLaoshiOpen] = useState(false);
  const [hasUnreadMistake, setHasUnreadMistake] = useState(false);

  const effectiveUnit = activeUnit ?? defaultUnit;

  // Derive masteredVocabulary strictly from completed units + currently active unit + enrolled SRS items
  const masteredVocabulary = useMemo<MasteredVocabEntry[]>(() => {
    const map = new Map<string, MasteredVocabEntry>();

    const addEntry = (hanzi: string, pinyin: string, meaningId: string) => {
      if (!hanzi) return;
      if (!map.has(hanzi)) {
        map.set(hanzi, { hanzi, pinyin, meaningId });
      }
    };

    // 1. Completed units
    for (const unit of SAMPLE_UNITS) {
      if (profile.completedNodes.includes(unit.unitId)) {
        for (const vocab of unit.vocabulary) {
          addEntry(vocab.hanzi, vocab.pinyin, vocab.meaningId);
        }
      }
    }

    // 2. Currently active / recommended unit
    if (effectiveUnit) {
      for (const vocab of effectiveUnit.vocabulary) {
        addEntry(vocab.hanzi, vocab.pinyin, vocab.meaningId);
      }
    }

    // 3. User's SRS deck
    for (const item of srsItems) {
      addEntry(item.hanzi, item.pinyin, item.meaningId);
    }

    return Array.from(map.values());
  }, [profile.completedNodes, effectiveUnit, srsItems]);

  const setActiveUnitContext = useCallback(
    (unit: UnitData | UnitDataV2 | null, stageLabel?: string) => {
      setActiveUnit(unit);
      setActiveStageLabel(
        stageLabel ?? (unit ? 'Tahap 1 · Kosakata & Radikal' : 'Peta Belajar Utama')
      );
    },
    []
  );

  const recordExerciseAttempt = useCallback(
    (attempt: Omit<LastExerciseAttempt, 'attemptId' | 'timestamp'>) => {
      const nextAttempt: LastExerciseAttempt = {
        ...attempt,
        attemptId: `${attempt.exerciseId}-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      setLastExerciseAttempt(nextAttempt);
      setHasUnreadMistake(!attempt.isCorrect);
    },
    []
  );

  const openLaoshiChat = useCallback(() => {
    setIsLaoshiOpen(true);
    setHasUnreadMistake(false);
  }, []);

  const closeLaoshiChat = useCallback(() => {
    setIsLaoshiOpen(false);
  }, []);

  const clearUnreadMistake = useCallback(() => {
    setHasUnreadMistake(false);
  }, []);

  const snapshot = useMemo<LearningContextSnapshot>(
    () => ({
      currentLevel: effectiveUnit?.level ?? 'Zero Beginner',
      currentUnitId: effectiveUnit?.unitId ?? 'm0-u01',
      currentUnitTitle: effectiveUnit?.title ?? '4 Nada & Fondasi Pinyin',
      activeStageLabel,
      activeGrammarFormula: effectiveUnit
        ? extractUnitGrammarFormula(effectiveUnit)
        : 'Nada 3 + Nada 3 → Dibaca Nada 2 + Nada 3',
      masteredVocabulary,
      lastExerciseAttempt,
    }),
    [effectiveUnit, activeStageLabel, masteredVocabulary, lastExerciseAttempt]
  );

  const value = useMemo<LearningContextValue>(
    () => ({
      snapshot,
      isLaoshiOpen,
      hasUnreadMistake,
      openLaoshiChat,
      closeLaoshiChat,
      setActiveUnitContext,
      setActiveStageLabel,
      recordExerciseAttempt,
      clearUnreadMistake,
    }),
    [
      snapshot,
      isLaoshiOpen,
      hasUnreadMistake,
      openLaoshiChat,
      closeLaoshiChat,
      setActiveUnitContext,
      setActiveStageLabel,
      recordExerciseAttempt,
      clearUnreadMistake,
    ]
  );

  return (
    <LearningContext.Provider value={value}>{children}</LearningContext.Provider>
  );
};

export function useLearningContext(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error('useLearningContext must be used inside LearningProvider');
  }
  return ctx;
}
