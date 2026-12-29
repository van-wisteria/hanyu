import React from 'react';
import { MOOD_DESCRIPTORS } from '../../data/mascotData';
import { PandaMood } from '../../types/app';
import { TactileButton } from '../ui/TactileButton';

interface MoodDemoBarProps {
  currentMood: PandaMood;
  onSelectMood: (mood: PandaMood) => void;
  compact?: boolean;
}

export const MoodDemoBar: React.FC<MoodDemoBarProps> = ({
  currentMood,
  onSelectMood,
  compact = false,
}) => {
  const activeDescriptor =
    MOOD_DESCRIPTORS.find((item) => item.mood === currentMood) ?? MOOD_DESCRIPTORS[0];

  return (
    <section
      aria-label="Uji 6 ekspresi Bao Laoshi"
      className="rounded-3xl bg-white border-2 border-cream-300 p-4"
    >
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2 className="text-sm font-bold text-ink-900">
          Uji 6 Ekspresi Bao Laoshi
        </h2>
        <span className="text-xs font-medium text-ink-500 whitespace-nowrap shrink-0">
          Mode {activeDescriptor.contextLabel}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {MOOD_DESCRIPTORS.map((item) => {
          const isSelected = item.mood === currentMood;
          return (
            <TactileButton
              key={item.mood}
              size="sm"
              variant={isSelected ? 'bamboo' : 'cream'}
              onClick={() => onSelectMood(item.mood)}
              aria-pressed={isSelected}
              className="w-full"
            >
              {item.label}
            </TactileButton>
          );
        })}
      </div>

      {!compact && (
        <p className="mt-3 pt-3 border-t border-cream-200 text-xs text-ink-500 leading-relaxed">
          <span className="font-semibold text-ink-900">{activeDescriptor.label}: </span>
          {activeDescriptor.description}
        </p>
      )}
    </section>
  );
};
