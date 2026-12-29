import React, { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { BottomNav } from './components/layout/BottomNav';
import { LaoshiFab } from './components/layout/LaoshiFab';
import { TopBar } from './components/layout/TopBar';
import { CheckpointPlayer } from './components/lesson/CheckpointPlayer';
import { UnitPlayer } from './components/lesson/UnitPlayer';
import { HanziTab } from './components/tabs/HanziTab';
import { LearnTab } from './components/tabs/LearnTab';
import { ProfileTab } from './components/tabs/ProfileTab';
import { ReviewTab } from './components/tabs/ReviewTab';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { LearningProvider } from './context/LearningContext';
import { UserDataProvider, useUserData } from './context/UserDataContext';
import { getLevelMeta } from './data/curriculum';
import { ActiveTab, PandaMood, UnitData } from './types/app';
import { CheckpointAssessmentData, UnitDataV2 } from './types/curriculum';

const DEFAULT_MOOD_BY_TAB: Record<ActiveTab, PandaMood> = {
  learn: 'idle',
  review: 'thinking',
  hanzi: 'artist',
  profile: 'idle',
};

const HanyuAppShell: React.FC = () => {
  const { profile } = useUserData();
  const [activeTab, setActiveTab] = useState<ActiveTab>('learn');
  const [mascotMood, setMascotMood] = useState<PandaMood>('idle');
  const [activeUnit, setActiveUnit] = useState<UnitData | UnitDataV2 | null>(null);
  const [activeCheckpoint, setActiveCheckpoint] =
    useState<CheckpointAssessmentData | null>(null);

  const handleTabChange = (nextTab: ActiveTab) => {
    setActiveTab(nextTab);
    setMascotMood(DEFAULT_MOOD_BY_TAB[nextTab]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeLevelMeta = getLevelMeta(profile.currentLevelId ?? 'M0');
  const levelLabel = activeLevelMeta
    ? activeLevelMeta.hsk3Band === 0
      ? 'Pre-A1 · Modul 0'
      : `HSK 3.0 L${activeLevelMeta.hsk3Band} · ${activeLevelMeta.cefrLevel}`
    : 'Pre-A1 · Modul 0';

  return (
    <MotionConfig reducedMotion="user">
      {/* Desktop Warm Bamboo-Cream Backdrop */}
      <div className="relative min-h-dvh w-full bg-cream-200 flex justify-center overflow-x-clip">
        {/* Subtle Decorative Bamboo Silhouettes Visible Only on Wide Desktop */}
        <svg
          aria-hidden="true"
          viewBox="0 0 220 520"
          className="hidden lg:block fixed left-6 bottom-0 w-44 h-auto text-bamboo-500/12 pointer-events-none select-none"
          fill="currentColor"
        >
          <rect x="44" y="40" width="12" height="480" rx="6" />
          <rect x="41" y="160" width="18" height="6" rx="3" />
          <rect x="41" y="300" width="18" height="6" rx="3" />
          <rect x="41" y="430" width="18" height="6" rx="3" />
          <path d="M 56 165 C 110 132, 154 140, 178 164 C 138 178, 92 184, 56 165 Z" />
          <path d="M 44 295 C 8 260, -10 278, 6 312 C 20 314, 34 308, 44 295 Z" />
          <path d="M 56 306 C 112 288, 152 308, 166 336 C 122 342, 86 332, 56 306 Z" />
          <rect x="92" y="130" width="9" height="390" rx="4.5" opacity="0.7" />
          <path d="M 101 220 C 145 198, 178 210, 194 232 C 156 242, 124 238, 101 220 Z" opacity="0.7" />
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 220 520"
          className="hidden lg:block fixed right-6 bottom-0 w-44 h-auto text-bamboo-500/12 pointer-events-none select-none -scale-x-100"
          fill="currentColor"
        >
          <rect x="44" y="80" width="12" height="440" rx="6" />
          <rect x="41" y="210" width="18" height="6" rx="3" />
          <rect x="41" y="350" width="18" height="6" rx="3" />
          <path d="M 56 215 C 110 182, 154 190, 178 214 C 138 228, 92 234, 56 215 Z" />
          <path d="M 56 355 C 108 334, 150 350, 166 378 C 120 385, 86 375, 56 355 Z" />
        </svg>

        {/* Responsive App Shell (Full-width mobile, max-w-5xl centered desktop) */}
        <div className="relative z-10 w-full max-w-5xl min-h-dvh bg-cream-50 flex flex-col lg:border-x-2 lg:border-cream-300/90 lg:shadow-[0_12px_48px_rgba(31,43,36,0.08)]">
          {/* Top Bar: Brand + Live Streak, XP, Hearts */}
          <TopBar
            stats={{
              hearts: profile.hearts,
              maxHearts: profile.maxHearts,
              xp: profile.xp,
              streak: profile.streak,
              levelLabel,
              pinyinMode: profile.pinyinMode,
            }}
          />

          {/* Main Tab Content Viewport */}
          <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-5 pb-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'learn' && (
                  <LearnTab
                    mood={mascotMood}
                    onChangeMood={setMascotMood}
                    onStartUnit={(unit) => setActiveUnit(unit)}
                    onStartCheckpoint={(cp) => setActiveCheckpoint(cp)}
                  />
                )}
                {activeTab === 'review' && (
                  <ReviewTab mood={mascotMood} onChangeMood={setMascotMood} />
                )}
                {activeTab === 'hanzi' && (
                  <HanziTab mood={mascotMood} onChangeMood={setMascotMood} />
                )}
                {activeTab === 'profile' && (
                  <ProfileTab mood={mascotMood} onChangeMood={setMascotMood} />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* 4-Tab Bottom Navigation */}
          <BottomNav activeTab={activeTab} onChangeTab={handleTabChange} />
        </div>
      </div>

      {/* Full-Screen 5-Stage Unit Player Modal */}
      {activeUnit && (
        <UnitPlayer
          unit={activeUnit}
          onClose={() => setActiveUnit(null)}
          onGoToReview={() => {
            setActiveUnit(null);
            handleTabChange('review');
          }}
        />
      )}

      {/* Full-Screen Checkpoint Evaluation Modal */}
      {activeCheckpoint && (
        <CheckpointPlayer
          checkpoint={activeCheckpoint}
          onClose={() => setActiveCheckpoint(null)}
        />
      )}

      {/* Floating Context-Aware Laoshi AI Tutor (Accessible on Tabs & Inside Units) */}
      <LaoshiFab inLesson={Boolean(activeUnit || activeCheckpoint)} />
    </MotionConfig>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <UserDataProvider>
        <LearningProvider>
          <HanyuAppShell />
        </LearningProvider>
      </UserDataProvider>
    </ErrorBoundary>
  );
}
