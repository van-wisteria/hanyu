import React from 'react';
import { BookOpen, Compass, RotateCcw, User } from 'lucide-react';
import { ActiveTab } from '../../types/app';

interface BottomNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'learn', label: 'Belajar', Icon: Compass },
  { id: 'review', label: 'Review', Icon: RotateCcw },
  { id: 'hanzi', label: 'Hanzi Bank', Icon: BookOpen },
  { id: 'profile', label: 'Profil', Icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      aria-label="Navigasi utama"
      className="sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t-2 border-cream-300 px-2 pt-1.5 pb-2"
    >
      <div className="grid grid-cols-4 gap-1 max-w-xl mx-auto">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 px-1 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${
                isActive
                  ? 'bg-bamboo-50 text-bamboo-600 border-2 border-bamboo-200 border-b-4'
                  : 'text-ink-500 hover:text-ink-900 hover:bg-cream-100 border-2 border-transparent'
              }`}
            >
              <Icon
                className={`w-5 h-5 transition-transform ${
                  isActive ? 'scale-105 stroke-[2.4]' : 'stroke-[2]'
                }`}
              />
              <span className="text-[11px] font-bold leading-tight whitespace-nowrap truncate max-w-full">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
