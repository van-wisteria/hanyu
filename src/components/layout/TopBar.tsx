import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Heart, Zap } from 'lucide-react';
import { UserStatsPreview } from '../../types/app';

interface TopBarProps {
  stats: UserStatsPreview;
}

type StatKey = 'streak' | 'xp' | 'hearts';

export const TopBar: React.FC<TopBarProps> = ({ stats }) => {
  const [openStat, setOpenStat] = useState<StatKey | null>(null);

  const toggleStat = (key: StatKey) => {
    setOpenStat((prev) => (prev === key ? null : key));
  };

  const statDetails: Record<StatKey, { title: string; body: string }> = {
    streak: {
      title: `Streak ${stats.streak} Hari`,
      body: 'Selesaikan minimal 1 sesi latihan atau review setiap hari agar api belajar tetap menyala. Progres tersimpan otomatis.',
    },
    xp: {
      title: `${stats.xp} XP Terkumpul`,
      body: 'Poin pengalaman dari setiap pelajaran, latihan goresan Hanzi, dan ulasan SRS harian.',
    },
    hearts: {
      title: `${stats.hearts} / ${stats.maxHearts} Hearts`,
      body: 'Nyawa digunakan saat menjawab kuis pelajaran. Salah menjawab mengurangi 1 hati dan Bao Laoshi akan membantu menjelaskan.',
    },
  };

  return (
    <header className="sticky top-0 z-30 bg-cream-50/95 backdrop-blur-md border-b border-cream-300">
      <div className="h-14 px-4 flex items-center justify-between gap-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display text-xl font-extrabold tracking-tight text-bamboo-600 whitespace-nowrap shrink-0">
            Hanyu
          </span>
        </div>

        {/* Zone 2: Gamification Indicators (Streak, XP, Hearts) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => toggleStat('streak')}
            aria-expanded={openStat === 'streak'}
            aria-label={`Streak harian: ${stats.streak} hari`}
            className={`min-h-[40px] px-2.5 rounded-2xl flex items-center gap-1.5 font-display font-bold text-sm tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey-500 ${
              openStat === 'streak'
                ? 'bg-honey-100 text-honey-700'
                : 'text-ink-900 hover:bg-cream-100'
            }`}
          >
            <Flame className="w-[18px] h-[18px] text-honey-500 fill-honey-400" />
            <span>{stats.streak}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStat('xp')}
            aria-expanded={openStat === 'xp'}
            aria-label={`Total XP: ${stats.xp}`}
            className={`min-h-[40px] px-2.5 rounded-2xl flex items-center gap-1.5 font-display font-bold text-sm tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
              openStat === 'xp'
                ? 'bg-bamboo-100 text-bamboo-700'
                : 'text-ink-900 hover:bg-cream-100'
            }`}
          >
            <Zap className="w-[18px] h-[18px] text-bamboo-500 fill-bamboo-400" />
            <span>{stats.xp}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStat('hearts')}
            aria-expanded={openStat === 'hearts'}
            aria-label={`Sisa Hearts: ${stats.hearts} dari ${stats.maxHearts}`}
            className={`min-h-[40px] px-2.5 rounded-2xl flex items-center gap-1.5 font-display font-bold text-sm tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral-500 ${
              openStat === 'hearts'
                ? 'bg-coral-100 text-coral-700'
                : 'text-ink-900 hover:bg-cream-100'
            }`}
          >
            <Heart className="w-[18px] h-[18px] text-coral-500 fill-coral-500" />
            <span>{stats.hearts}</span>
          </button>
        </div>
      </div>

      {/* Expandable Stat Explanation Popover */}
      <AnimatePresence>
        {openStat && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="px-4 pb-3"
          >
            <div className="rounded-2xl bg-white border-2 border-cream-300 px-3.5 py-2.5 flex items-start justify-between gap-3 shadow-sm">
              <div>
                <p className="text-xs font-bold text-ink-900">
                  {statDetails[openStat].title}
                </p>
                <p className="text-xs text-ink-500 mt-0.5 leading-relaxed">
                  {statDetails[openStat].body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenStat(null)}
                className="text-xs font-semibold text-bamboo-600 hover:text-bamboo-700 px-2 py-1 shrink-0 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
