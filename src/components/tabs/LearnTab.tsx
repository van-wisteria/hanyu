import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Map as MapIcon } from 'lucide-react';
import { useUserData } from '../../context/UserDataContext';
import { CURRICULUM_ROADMAP } from '../../data/curriculum';
import { getAuthoredCheckpoint } from '../../data/curriculum/checkpoints';
import { getAuthoredUnitV2 } from '../../data/curriculum/units';
import { MOOD_DESCRIPTORS } from '../../data/mascotData';
import { getUnitById } from '../../data/units';
import { MascotGreeting, PandaMood, UnitData } from '../../types/app';
import { CheckpointAssessmentData, UnitDataV2 } from '../../types/curriculum';
import {
  computeGlobalCompletedUnitsCount,
  computeLevelCompletionSummary,
  getLinkedSampleUnitId,
  resolveNodeStatus,
} from '../../utils/unitProgressHelpers';
import { RoadmapCheckpointCard } from '../learn/RoadmapCheckpointCard';
import { RoadmapLevelSelector } from '../learn/RoadmapLevelSelector';
import { RoadmapUnitCard } from '../learn/RoadmapUnitCard';
import { MoodDemoBar } from '../mascot/MoodDemoBar';
import { PandaMascot } from '../mascot/PandaMascot';

interface LearnTabProps {
  mood: PandaMood;
  onChangeMood: (mood: PandaMood) => void;
  onStartUnit: (unit: UnitData | UnitDataV2) => void;
  onStartCheckpoint?: (checkpoint: CheckpointAssessmentData) => void;
}

export const LearnTab: React.FC<LearnTabProps> = ({
  mood,
  onChangeMood,
  onStartUnit,
  onStartCheckpoint,
}) => {
  const {
    profile,
    unitProgress,
    setPinyinMode,
    setActiveRoadmapPosition,
  } = useUserData();

  const initialLevelId = useMemo(() => {
    const saved = profile.currentLevelId;
    if (saved && CURRICULUM_ROADMAP.levels.some((l) => l.levelId === saved)) {
      return saved;
    }
    return CURRICULUM_ROADMAP.levels[0].levelId;
  }, [profile.currentLevelId]);

  const [selectedLevelId, setSelectedLevelId] = useState<string>(initialLevelId);
  const [speechOverride, setSpeechOverride] = useState<MascotGreeting | null>(
    MOOD_DESCRIPTORS[0].sampleSpeech
  );

  const activeLevel = useMemo(
    () =>
      CURRICULUM_ROADMAP.levels.find((l) => l.levelId === selectedLevelId) ??
      CURRICULUM_ROADMAP.levels[0],
    [selectedLevelId]
  );

  // Track expanded blocks by blockId; default to the first block of the active level
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>(() => {
    const firstBlockId = activeLevel.blocks[0]?.blockId;
    return firstBlockId ? { [firstBlockId]: true } : {};
  });

  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(() => {
    const currentId = profile.currentUnitId;
    if (currentId && activeLevel.blocks.some((b) => b.unitIds.includes(currentId))) {
      return currentId;
    }
    return activeLevel.blocks[0]?.unitIds[0] ?? null;
  });

  const unitById = useMemo(() => {
    const map = new Map<string, (typeof CURRICULUM_ROADMAP.units)[number]>();
    for (const u of CURRICULUM_ROADMAP.units) {
      map.set(u.unitId, u);
    }
    return map;
  }, []);

  const checkpointById = useMemo(() => {
    const map = new Map<string, (typeof CURRICULUM_ROADMAP.checkpoints)[number]>();
    for (const cp of CURRICULUM_ROADMAP.checkpoints) {
      map.set(cp.checkpointId, cp);
    }
    return map;
  }, []);

  const totalUnitsCount = CURRICULUM_ROADMAP.units.length;
  const globalCompletedCount = useMemo(
    () => computeGlobalCompletedUnitsCount(unitProgress, profile.completedNodes),
    [unitProgress, profile.completedNodes]
  );

  const handleSelectMood = (nextMood: PandaMood) => {
    onChangeMood(nextMood);
    const descriptor = MOOD_DESCRIPTORS.find((m) => m.mood === nextMood);
    if (descriptor) {
      setSpeechOverride(descriptor.sampleSpeech);
    }
  };

  const handleSelectLevel = (nextLevelId: string) => {
    setSelectedLevelId(nextLevelId);
    const nextLevel = CURRICULUM_ROADMAP.levels.find((l) => l.levelId === nextLevelId);
    const firstBlock = nextLevel?.blocks[0];
    const focusUnitInLevel =
      profile.currentUnitId && nextLevel?.blocks.some((b) => b.unitIds.includes(profile.currentUnitId!))
        ? profile.currentUnitId
        : firstBlock?.unitIds[0] ?? null;

    if (firstBlock) {
      const targetBlock =
        nextLevel?.blocks.find((b) => focusUnitInLevel && b.unitIds.includes(focusUnitInLevel)) ??
        firstBlock;
      setExpandedBlocks((prev) => ({
        ...prev,
        [targetBlock.blockId]: true,
      }));
    }
    setExpandedUnitId(focusUnitInLevel);
    setActiveRoadmapPosition(nextLevelId, focusUnitInLevel ?? undefined);
  };

  const toggleBlock = (blockId: string) => {
    setExpandedBlocks((prev) => ({
      ...prev,
      [blockId]: !prev[blockId],
    }));
  };

  const getLevelStats = (levelId: string) =>
    computeLevelCompletionSummary(levelId, unitProgress, profile.completedNodes);

  return (
    <div className="space-y-6 pb-20">
      {/* Top Desktop 2-Column Split: Bao Laoshi Hero + Roadmap Level Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] gap-5 items-stretch">
        {/* Bao Laoshi Hero Stage */}
        <section className="rounded-3xl bg-cream-100 border-2 border-cream-300 px-5 pt-4 pb-5 flex flex-col justify-between">
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <h1 className="text-xl font-extrabold text-ink-900">Jalur Belajar</h1>
            <span className="text-xs font-semibold text-ink-500 tabular-nums">
              {globalCompletedCount} / {totalUnitsCount} Unit
            </span>
          </div>

          <PandaMascot
            mood={mood}
            size="lg"
            interactive={true}
            customSpeech={speechOverride}
            showSpeechBubble={true}
            onTap={(greeting) => setSpeechOverride(greeting)}
          />
        </section>

        {/* Multi-Level Roadmap Selector (M0 → L4 / Pre-A1 → B2) */}
        <section aria-label="Peta jalan kurikulum HSK 3.0 dan CEFR" className="space-y-3 flex flex-col">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-extrabold text-ink-900 flex items-center gap-1.5">
              <MapIcon className="w-4 h-4 text-bamboo-600" />
              Peta Kurikulum
            </h2>
            <span className="text-[11px] font-semibold text-ink-500">
              HSK 3.0 · GF0025-2021
            </span>
          </div>

          <RoadmapLevelSelector
            levels={CURRICULUM_ROADMAP.levels}
            activeLevelId={activeLevel.levelId}
            onSelectLevel={handleSelectLevel}
            getLevelStats={getLevelStats}
            currentPinyinMode={profile.pinyinMode}
            onChangePinyinMode={setPinyinMode}
          />
        </section>
      </div>

      {/* Thematic Blocks, Units & Checkpoints */}
      <section aria-label={`Blok pembelajaran ${activeLevel.title}`} className="space-y-3.5">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-base font-extrabold text-ink-900">
            Blok &amp; Unit ({activeLevel.blocks.length} Blok)
          </h2>
          <span className="text-[11px] font-semibold text-ink-500 tabular-nums">
            {activeLevel.plannedUnitCount} unit · {activeLevel.plannedCheckpointCount} pos
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {activeLevel.blocks.map((block, blockIndex) => {
            const blockUnits = block.unitIds
              .map((id) => unitById.get(id))
              .filter((u): u is NonNullable<typeof u> => Boolean(u));
            const checkpoint = checkpointById.get(block.checkpointId);
            const completedInBlock = blockUnits.filter(
              (u) => resolveNodeStatus(u.unitId, unitProgress, profile.completedNodes) === 'completed'
            ).length;
            const isBlockExpanded =
              expandedBlocks[block.blockId] ?? (blockIndex === 0);

            const checkpointStatus = checkpoint
              ? resolveNodeStatus(checkpoint.checkpointId, unitProgress, profile.completedNodes)
              : 'not_started';
            const checkpointPrereqsDone = checkpoint
              ? checkpoint.prerequisiteUnitIds.filter(
                  (id) => resolveNodeStatus(id, unitProgress, profile.completedNodes) === 'completed'
                ).length
              : 0;

            return (
              <div
                key={block.blockId}
                className="rounded-3xl bg-cream-100/70 border-2 border-cream-300 overflow-hidden"
              >
                {/* Collapsible Block Header */}
                <button
                  type="button"
                  onClick={() => toggleBlock(block.blockId)}
                  aria-expanded={isBlockExpanded}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-cream-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-extrabold text-bamboo-700 bg-bamboo-50 border border-bamboo-200 px-2 py-0.5 rounded-lg">
                        Blok {block.order}
                      </span>
                      <span className="text-[11px] font-semibold text-ink-500 tabular-nums">
                        {completedInBlock}/{blockUnits.length} unit
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-ink-900 mt-1 leading-snug">
                      {block.title}
                    </h3>
                    <p className="text-xs text-ink-500 mt-0.5 leading-relaxed">
                      {block.themeFocus}
                    </p>
                  </div>

                  <span className="text-ink-400 shrink-0">
                    {isBlockExpanded ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isBlockExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3 pb-4 pt-1 border-t border-cream-200/80">
                        {/* Vertical Bamboo Path Connector */}
                        <div className="relative pl-5 space-y-2.5 pt-2.5">
                          <div
                            aria-hidden="true"
                            className="absolute left-[7px] top-5 bottom-5 w-0.5 bg-bamboo-200 rounded-full"
                          />

                          {blockUnits.map((unit) => {
                            const status = resolveNodeStatus(
                              unit.unitId,
                              unitProgress,
                              profile.completedNodes
                            );
                            const authoredV2Unit = getAuthoredUnitV2(unit.unitId);
                            const sampleUnitId = authoredV2Unit ? null : getLinkedSampleUnitId(unit);
                            const sampleUnit = sampleUnitId ? getUnitById(sampleUnitId) : undefined;
                            const playableUnit = authoredV2Unit ?? sampleUnit;
                            const isExpanded = expandedUnitId === unit.unitId;
                            const isCurrentFocus = profile.currentUnitId === unit.unitId;

                            return (
                              <div key={unit.unitId} className="relative">
                                <span
                                  aria-hidden="true"
                                  className={`absolute -left-[18px] top-6 w-2.5 h-2.5 rounded-full border-2 ${
                                    status === 'completed'
                                      ? 'bg-honey-500 border-honey-600'
                                      : isCurrentFocus
                                        ? 'bg-bamboo-500 border-bamboo-600'
                                        : 'bg-cream-50 border-bamboo-300'
                                  }`}
                                />
                                <RoadmapUnitCard
                                  unit={unit}
                                  status={status}
                                  progressRecord={unitProgress[unit.unitId]}
                                  isExpanded={isExpanded}
                                  isCurrentFocus={isCurrentFocus}
                                  hasPlayableDemo={Boolean(playableUnit)}
                                  isFullUnitV2={Boolean(authoredV2Unit)}
                                  onToggleExpand={() =>
                                    setExpandedUnitId((prev) =>
                                      prev === unit.unitId ? null : unit.unitId
                                    )
                                  }
                                  onLaunchDemo={
                                    playableUnit ? () => onStartUnit(playableUnit) : undefined
                                  }
                                  onSetFocusUnit={() =>
                                    setActiveRoadmapPosition(unit.levelId, unit.unitId)
                                  }
                                />
                              </div>
                            );
                          })}

                          {checkpoint && (() => {
                            const authoredCheckpoint = getAuthoredCheckpoint(
                              checkpoint.checkpointId
                            );
                            return (
                              <div className="relative pt-1">
                                <span
                                  aria-hidden="true"
                                  className={`absolute -left-[18px] top-7 w-2.5 h-2.5 rounded-full border-2 ${
                                    checkpointStatus === 'completed'
                                      ? 'bg-honey-500 border-honey-600'
                                      : authoredCheckpoint || checkpoint.isLevelFinalExam
                                        ? 'bg-honey-300 border-honey-500'
                                        : 'bg-cream-200 border-cream-400'
                                  }`}
                                />
                                <RoadmapCheckpointCard
                                  checkpoint={checkpoint}
                                  completedPrereqCount={checkpointPrereqsDone}
                                  status={checkpointStatus}
                                  hasPlayableCheckpoint={Boolean(authoredCheckpoint)}
                                  onLaunchCheckpoint={
                                    authoredCheckpoint && onStartCheckpoint
                                      ? () => onStartCheckpoint(authoredCheckpoint)
                                      : undefined
                                  }
                                />
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Expression Interactive Demo Playground */}
      <MoodDemoBar currentMood={mood} onSelectMood={handleSelectMood} compact />
    </div>
  );
};
