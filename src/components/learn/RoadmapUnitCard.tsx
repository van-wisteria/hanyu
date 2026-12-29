import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { getGrammarPointById } from '../../data/curriculum';
import { RoadmapUnitNode, UnitProgressRecord } from '../../types/curriculum';
import { TactileButton } from '../ui/TactileButton';

interface RoadmapUnitCardProps {
  unit: RoadmapUnitNode;
  status: 'not_started' | 'in_progress' | 'completed';
  progressRecord?: UnitProgressRecord;
  isExpanded: boolean;
  isCurrentFocus: boolean;
  hasPlayableDemo: boolean;
  isFullUnitV2?: boolean;
  onToggleExpand: () => void;
  onLaunchDemo?: () => void;
  onSetFocusUnit: () => void;
}

export const RoadmapUnitCard: React.FC<RoadmapUnitCardProps> = ({
  unit,
  status,
  progressRecord,
  isExpanded,
  isCurrentFocus,
  hasPlayableDemo,
  isFullUnitV2 = false,
  onToggleExpand,
  onLaunchDemo,
  onSetFocusUnit,
}) => {
  const isCompleted = status === 'completed';
  const isInProgress = status === 'in_progress';
  const sessionsDone = progressRecord?.completedSessionIds.length ?? 0;

  return (
    <div
      className={`rounded-3xl border-2 transition-colors ${
        isCompleted
          ? 'bg-bamboo-50/50 border-bamboo-400'
          : isCurrentFocus
            ? 'bg-white border-bamboo-500 shadow-[0_4px_16px_rgba(46,158,91,0.10)]'
            : 'bg-white border-cream-300'
      }`}
    >
      <div className="p-3.5 flex items-center gap-3">
        {/* Left Tactile Node Button */}
        <button
          type="button"
          onClick={() => {
            if (hasPlayableDemo && onLaunchDemo) {
              onLaunchDemo();
            } else {
              onToggleExpand();
            }
          }}
          aria-label={
            hasPlayableDemo
              ? `Mulai contoh ${unit.unitCode}: ${unit.title}`
              : `Lihat detail ${unit.unitCode}: ${unit.title}`
          }
          className={`w-11 h-11 rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
            isCompleted
              ? 'bg-honey-500 border-honey-600 text-ink-900'
              : hasPlayableDemo
                ? 'bg-bamboo-500 border-bamboo-600 text-white'
                : isInProgress
                  ? 'bg-bamboo-100 border-bamboo-300 text-bamboo-700'
                  : 'bg-cream-100 border-cream-300 text-ink-500'
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : hasPlayableDemo ? (
            <Play className="w-4 h-4 fill-white ml-0.5" />
          ) : isInProgress ? (
            <span className="font-display text-xs font-extrabold tabular-nums">
              {sessionsDone}/5
            </span>
          ) : (
            <span className="font-display text-xs font-extrabold tabular-nums">
              {unit.orderInLevel}
            </span>
          )}
        </button>

        {/* Unit Summary Header */}
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={isExpanded}
          className="min-w-0 flex-1 flex items-center justify-between gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 rounded-xl"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-ink-500">
                {unit.unitCode}
              </span>
              {hasPlayableDemo && (
                <span className="text-[10px] font-bold text-bamboo-700 bg-bamboo-50 border border-bamboo-200 px-1.5 py-0.5 rounded-md">
                  {isFullUnitV2 ? 'Unit Lengkap' : 'Demo Siap'}
                </span>
              )}
              {isCompleted && progressRecord?.canDoPassed && (
                <span className="text-[10px] font-bold text-honey-700 bg-honey-100 px-1.5 py-0.5 rounded-md">
                  Can-Do ✓
                </span>
              )}
              {isCurrentFocus && !isCompleted && (
                <span className="text-[10px] font-bold text-bamboo-700 bg-cream-100 border border-cream-300 px-1.5 py-0.5 rounded-md">
                  Aktif
                </span>
              )}
            </div>

            <h3 className="text-sm font-bold text-ink-900 mt-0.5 leading-snug">
              {unit.title}
            </h3>
            <p className="text-xs text-ink-500 mt-0.5 line-clamp-1">
              {unit.subtitle}
            </p>
          </div>

          <span className="text-ink-400 shrink-0">
            {isExpanded ? (
              <ChevronUp className="w-5 h-5" />
            ) : (
              <ChevronDown className="w-5 h-5" />
            )}
          </span>
        </button>
      </div>

      {/* Expandable Detail Drawer */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16 }}
            className="overflow-hidden"
          >
            <div className="px-3.5 pb-3.5 pt-2.5 border-t border-cream-200 space-y-3">
              {/* Target Density Strip */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-ink-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-bamboo-600" />
                  {unit.targetVocabCount} kata · {unit.targetReadHanziCount} baca / {unit.targetWriteHanziCount} tulis
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-honey-600" />
                  ~{unit.estimatedMinutes} mnt · {unit.targetExerciseCount} soal
                </span>
              </div>

              {/* 50 / 30 / 20 Skill Distribution Bar */}
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full overflow-hidden flex bg-cream-200">
                  <div
                    className="h-full bg-bamboo-500"
                    style={{ width: `${unit.skillWeights.listenSpeak * 100}%` }}
                  />
                  <div
                    className="h-full bg-honey-500"
                    style={{ width: `${unit.skillWeights.hanzi * 100}%` }}
                  />
                  <div
                    className="h-full bg-coral-400"
                    style={{ width: `${unit.skillWeights.grammar * 100}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] font-semibold text-ink-500 tabular-nums">
                  <span>Bicara/Dengar 50%</span>
                  <span>Hanzi 30%</span>
                  <span>Tata Bhs 20%</span>
                </div>
              </div>

              {/* CEFR Can-Do Objectives */}
              <div className="rounded-2xl bg-cream-50 border border-cream-200 p-2.5 space-y-1.5">
                <p className="text-[11px] font-bold text-ink-900 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-bamboo-600 shrink-0" />
                  Indikator Can-Do ({unit.cefrLevel})
                </p>
                {unit.canDoObjectives.map((obj) => (
                  <p key={obj} className="text-xs text-ink-600 leading-relaxed pl-5">
                    {obj}
                  </p>
                ))}
              </div>

              {/* Mapped Grammar Points from grammarMatrix.json */}
              {unit.grammarPointIds.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-ink-700">
                    Poin Tata Bahasa ({unit.grammarPointIds.length})
                  </p>
                  <div className="space-y-1.5">
                    {unit.grammarPointIds.map((gId) => {
                      const pt = getGrammarPointById(gId);
                      if (!pt) return null;
                      return (
                        <div
                          key={gId}
                          className="rounded-xl bg-white border border-cream-200 px-2.5 py-2"
                        >
                          <p className="text-xs font-bold text-ink-900 leading-snug">
                            <span className="text-bamboo-700 font-mono text-[10px] mr-1.5">
                              {pt.grammarId}
                            </span>
                            {pt.titleId}
                          </p>
                          <p className="text-[11px] font-hanzi text-ink-600 mt-0.5">
                            {pt.pattern}
                          </p>
                          <p className="text-[11px] text-ink-500 mt-0.5 leading-relaxed">
                            {pt.idContrastNote}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2 pt-1">
                {hasPlayableDemo && onLaunchDemo ? (
                  <TactileButton
                    size="md"
                    variant={isCompleted ? 'honey' : 'bamboo'}
                    onClick={onLaunchDemo}
                    fullWidth
                  >
                    {isCompleted ? (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>{isFullUnitV2 ? 'Ulangi Unit' : 'Ulangi Demo Unit'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-white" />
                        <span>{isFullUnitV2 ? 'Mulai Unit' : 'Mulai Demo Unit'}</span>
                      </>
                    )}
                  </TactileButton>
                ) : (
                  <button
                    type="button"
                    onClick={onSetFocusUnit}
                    className={`flex-1 min-h-[42px] rounded-2xl border-2 px-3 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isCurrentFocus
                        ? 'bg-bamboo-50 border-bamboo-300 text-bamboo-700'
                        : 'bg-cream-100 border-cream-300 text-ink-700 hover:bg-cream-200'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>
                      {isCurrentFocus
                        ? 'Posisi Fokus Aktif · Konten Bertahap'
                        : 'Tandai Posisi Belajar'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
