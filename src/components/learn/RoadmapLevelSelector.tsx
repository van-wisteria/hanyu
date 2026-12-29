import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ChevronDown, ChevronUp, Eye, EyeOff, Sparkles } from 'lucide-react';
import { PinyinMode } from '../../types/app';
import { CurriculumLevelMeta } from '../../types/curriculum';

interface RoadmapLevelSelectorProps {
  levels: CurriculumLevelMeta[];
  activeLevelId: string;
  onSelectLevel: (levelId: string) => void;
  getLevelStats: (levelId: string) => {
    completedUnits: number;
    totalUnits: number;
    completedCheckpoints: number;
    totalCheckpoints: number;
    percent: number;
  };
  currentPinyinMode: PinyinMode;
  onChangePinyinMode: (mode: PinyinMode) => void;
}

const PINYIN_OPTIONS: { mode: PinyinMode; label: string; shortDesc: string }[] = [
  { mode: 'always_show', label: 'Tampil', shortDesc: 'Pemula' },
  { mode: 'tap_to_reveal', label: 'Ketuk', shortDesc: 'Transisi' },
  { mode: 'hanzi_only', label: 'Hanzi', shortDesc: 'Mahir' },
];

function getPinyinLabel(mode: PinyinMode): string {
  if (mode === 'always_show') return 'Tampil Penuh';
  if (mode === 'tap_to_reveal') return 'Ketuk untuk Lihat';
  return 'Hanzi Murni';
}

export const RoadmapLevelSelector: React.FC<RoadmapLevelSelectorProps> = ({
  levels,
  activeLevelId,
  onSelectLevel,
  getLevelStats,
  currentPinyinMode,
  onChangePinyinMode,
}) => {
  const [showCanDo, setShowCanDo] = useState(false);
  const activeLevel = levels.find((l) => l.levelId === activeLevelId) ?? levels[0];
  const stats = getLevelStats(activeLevel.levelId);
  const isUsingRecommendedPinyin = currentPinyinMode === activeLevel.defaultPinyinMode;

  return (
    <div className="space-y-3">
      {/* Horizontal Scrollable 5-Level Rail */}
      <div
        role="tablist"
        aria-label="Pilih level HSK 3.0 dan CEFR"
        className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1"
      >
        {levels.map((lvl) => {
          const isSelected = lvl.levelId === activeLevel.levelId;
          const lvlStats = getLevelStats(lvl.levelId);
          const shortCode = lvl.hsk3Band === 0 ? 'M0' : `L${lvl.hsk3Band}`;

          return (
            <button
              key={lvl.levelId}
              role="tab"
              aria-selected={isSelected}
              type="button"
              onClick={() => {
                onSelectLevel(lvl.levelId);
                setShowCanDo(false);
              }}
              className={`shrink-0 rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] px-3.5 py-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
                isSelected
                  ? 'bg-bamboo-500 border-bamboo-600 text-white'
                  : 'bg-white border-cream-300 text-ink-900 hover:bg-cream-50'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-extrabold">{shortCode}</span>
                <span
                  className={`text-[11px] font-bold px-1.5 py-0.5 rounded-lg ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-cream-100 text-ink-600'
                  }`}
                >
                  {lvl.cefrLevel}
                </span>
              </div>
              <p
                className={`text-[11px] font-semibold mt-0.5 tabular-nums ${
                  isSelected ? 'text-bamboo-50' : 'text-ink-500'
                }`}
              >
                {lvlStats.completedUnits}/{lvlStats.totalUnits} unit
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Level Summary Card */}
      <div className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-bamboo-600">
              {activeLevel.stageLabel} · CEFR {activeLevel.cefrLevel}
            </p>
            <h2 className="text-base font-extrabold text-ink-900 mt-0.5 leading-snug">
              {activeLevel.title}
            </h2>
            <p className="text-xs text-ink-500 mt-1 leading-relaxed">
              {activeLevel.subtitle}
            </p>
          </div>
          <span className="shrink-0 font-display text-sm font-extrabold text-bamboo-700 bg-bamboo-50 border border-bamboo-200 px-2.5 py-1 rounded-xl tabular-nums">
            {stats.percent}%
          </span>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="h-2.5 w-full rounded-full bg-cream-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-bamboo-500 transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-ink-500 tabular-nums">
            <span>
              {stats.completedUnits} / {stats.totalUnits} unit selesai
            </span>
            <span>
              {stats.completedCheckpoints} / {stats.totalCheckpoints} pos evaluasi
            </span>
          </div>
        </div>

        {/* Official GF0025-2021 Quota Grid */}
        <div className="grid grid-cols-4 gap-1.5">
          {activeLevel.hsk3Band === 0 ? (
            <>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">60</p>
                <p className="text-[10px] font-semibold text-ink-500">Frasa</p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">24</p>
                <p className="text-[10px] font-semibold text-ink-500">Radikal</p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">8</p>
                <p className="text-[10px] font-semibold text-ink-500">Goresan</p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">12</p>
                <p className="text-[10px] font-semibold text-ink-500">Aturan</p>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">
                  {activeLevel.officialQuota.vocabNew}
                </p>
                <p className="text-[10px] font-semibold text-ink-500">Kata Baru</p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">
                  {activeLevel.officialQuota.readHanziNew}
                </p>
                <p className="text-[10px] font-semibold text-ink-500">Baca</p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">
                  {activeLevel.officialQuota.writeHanziNew}
                </p>
                <p className="text-[10px] font-semibold text-ink-500">Tulis</p>
              </div>
              <div className="rounded-2xl bg-cream-50 border border-cream-200 px-2 py-2 text-center">
                <p className="font-display text-sm font-extrabold text-ink-900 tabular-nums">
                  {activeLevel.officialQuota.grammarNew}
                </p>
                <p className="text-[10px] font-semibold text-ink-500">Tata Bhs</p>
              </div>
            </>
          )}
        </div>

        {/* Gradual Pinyin Fading Strip */}
        <div className="rounded-2xl bg-cream-100 border border-cream-200 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-ink-900">
              {currentPinyinMode === 'hanzi_only' ? (
                <EyeOff className="w-3.5 h-3.5 text-bamboo-600 shrink-0" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-bamboo-600 shrink-0" />
              )}
              <span>Mode Pinyin Bertahap</span>
            </div>
            <span className="text-[10px] font-semibold text-ink-500">
              Saran {activeLevel.cefrLevel}: {getPinyinLabel(activeLevel.defaultPinyinMode)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {PINYIN_OPTIONS.map((opt) => {
              const active = currentPinyinMode === opt.mode;
              const isRec = activeLevel.defaultPinyinMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => onChangePinyinMode(opt.mode)}
                  className={`rounded-xl px-2 py-1.5 text-center border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
                    active
                      ? 'bg-bamboo-500 border-bamboo-600 text-white'
                      : 'bg-white border-cream-300 text-ink-700 hover:bg-cream-50'
                  }`}
                >
                  <span className="block text-xs font-bold leading-tight">{opt.label}</span>
                  <span
                    className={`block text-[10px] font-medium mt-0.5 ${
                      active ? 'text-bamboo-50' : 'text-ink-400'
                    }`}
                  >
                    {isRec ? 'Disarankan' : opt.shortDesc}
                  </span>
                </button>
              );
            })}
          </div>
          {!isUsingRecommendedPinyin && (
            <button
              type="button"
              onClick={() => onChangePinyinMode(activeLevel.defaultPinyinMode)}
              className="w-full text-[11px] font-semibold text-bamboo-700 hover:text-bamboo-800 text-center cursor-pointer"
            >
              Terapkan saran {activeLevel.cefrLevel}: {getPinyinLabel(activeLevel.defaultPinyinMode)}
            </button>
          )}
        </div>

        {/* Expandable Level Exit Can-Do Criteria */}
        <button
          type="button"
          onClick={() => setShowCanDo((prev) => !prev)}
          aria-expanded={showCanDo}
          className="w-full flex items-center justify-between text-xs font-bold text-ink-700 pt-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 rounded-lg"
        >
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-honey-600" />
            Target Kemahiran CEFR {activeLevel.cefrLevel} (Can-Do)
          </span>
          {showCanDo ? (
            <ChevronUp className="w-4 h-4 text-ink-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-ink-400" />
          )}
        </button>

        <AnimatePresence initial={false}>
          {showCanDo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden"
            >
              <ul className="space-y-1.5 pt-1 border-t border-cream-200">
                {activeLevel.canDoExitCriteria.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-ink-600 leading-relaxed">
                    <BookOpen className="w-3.5 h-3.5 text-bamboo-500 mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
