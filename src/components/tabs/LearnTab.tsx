import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useUserData } from '../../context/UserDataContext';
import { MOOD_DESCRIPTORS } from '../../data/mascotData';
import { SAMPLE_UNITS } from '../../data/units';
import { MascotGreeting, PandaMood, UnitData } from '../../types/app';
import { MoodDemoBar } from '../mascot/MoodDemoBar';
import { PandaMascot } from '../mascot/PandaMascot';
import { TactileButton } from '../ui/TactileButton';

interface LearnTabProps {
  mood: PandaMood;
  onChangeMood: (mood: PandaMood) => void;
  onStartUnit: (unit: UnitData) => void;
}

export const LearnTab: React.FC<LearnTabProps> = ({
  mood,
  onChangeMood,
  onStartUnit,
}) => {
  const { profile } = useUserData();
  const [speechOverride, setSpeechOverride] = useState<MascotGreeting | null>(
    MOOD_DESCRIPTORS[0].sampleSpeech
  );
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(
    SAMPLE_UNITS[0]?.unitId ?? null
  );

  const handleSelectMood = (nextMood: PandaMood) => {
    onChangeMood(nextMood);
    const descriptor = MOOD_DESCRIPTORS.find((m) => m.mood === nextMood);
    if (descriptor) {
      setSpeechOverride(descriptor.sampleSpeech);
    }
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Bao Laoshi Hero Stage */}
      <section className="rounded-3xl bg-cream-100 border-2 border-cream-300 px-4 pt-4 pb-5">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <h1 className="text-xl font-extrabold text-ink-900">Jalur Belajar</h1>
          <span className="text-xs font-semibold text-ink-500">
            {profile.completedNodes.length} / {SAMPLE_UNITS.length} Unit Selesai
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

      {/* Playable 5-Stage Units (Fase 3 Lesson Engine) */}
      <section aria-label="Daftar unit pembelajaran" className="space-y-3">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-base font-extrabold text-ink-900">
            Unit Siap Dipelajari
          </h2>
          <span className="text-xs font-medium text-ink-500">
            Kosakata · Teacher Talk · Kuis
          </span>
        </div>

        <div className="space-y-3">
          {SAMPLE_UNITS.map((unit, index) => {
            const isExpanded = expandedUnitId === unit.unitId;
            const isCompleted = profile.completedNodes.includes(unit.unitId);

            return (
              <div
                key={unit.unitId}
                className={`rounded-3xl border-2 transition-colors ${
                  isCompleted
                    ? 'bg-bamboo-50/40 border-bamboo-400'
                    : 'bg-white border-cream-300'
                }`}
              >
                <div className="p-4 flex items-center gap-3.5">
                  {/* Tactile Launch Icon */}
                  <button
                    type="button"
                    onClick={() => onStartUnit(unit)}
                    aria-label={`Mulai ${unit.unitCode}: ${unit.title}`}
                    className={`w-12 h-12 rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
                      isCompleted
                        ? 'bg-honey-500 border-honey-600 text-ink-900'
                        : 'bg-bamboo-500 border-bamboo-600 text-white'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <Play className="w-5 h-5 fill-white ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedUnitId((prev) =>
                        prev === unit.unitId ? null : unit.unitId
                      )
                    }
                    aria-expanded={isExpanded}
                    className="min-w-0 flex-1 flex items-center justify-between gap-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 rounded-xl"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink-500">
                        {unit.unitCode} · {unit.vocabulary.length} Kata · {unit.exercises.length} Soal
                        {isCompleted ? ' · Selesai' : ''}
                      </p>
                      <h3 className="text-sm font-bold text-ink-900 mt-0.5 leading-snug">
                        {index + 1}. {unit.title}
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

                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-2 border-t border-cream-200 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-bamboo-700">
                          <Headphones className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{unit.teacherTalk.title}</span>
                        </div>

                        <ol className="space-y-1">
                          {unit.stagesOverview.map((stageLabel) => (
                            <li
                              key={stageLabel}
                              className="text-xs text-ink-700 font-medium leading-relaxed"
                            >
                              {stageLabel}
                            </li>
                          ))}
                        </ol>

                        <div className="pt-1">
                          <TactileButton
                            size="md"
                            variant={isCompleted ? 'honey' : 'bamboo'}
                            onClick={() => onStartUnit(unit)}
                            fullWidth
                          >
                            {isCompleted ? (
                              <>
                                <RotateCcw className="w-4 h-4" />
                                <span>Ulangi {unit.unitCode}</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4 fill-white" />
                                <span>Mulai {unit.unitCode}</span>
                              </>
                            )}
                          </TactileButton>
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
