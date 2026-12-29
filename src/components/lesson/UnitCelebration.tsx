import React from 'react';
import { motion } from 'framer-motion';
import { Award, Layers, Target, Zap } from 'lucide-react';
import { UnitCompletionSummary } from '../../types/app';
import { PandaMascot } from '../mascot/PandaMascot';
import { TactileButton } from '../ui/TactileButton';

interface UnitCelebrationProps {
  unitCode: string;
  unitTitle: string;
  summary: UnitCompletionSummary;
  onContinuePath: () => void;
  onOpenReview: () => void;
}

export const UnitCelebration: React.FC<UnitCelebrationProps> = ({
  unitCode,
  unitTitle,
  summary,
  onContinuePath,
  onOpenReview,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="flex-1 flex flex-col justify-between py-4 gap-5"
    >
      <div className="space-y-5 text-center">
        {/* Celebration Banner */}
        <div className="rounded-3xl bg-cream-100 border-2 border-honey-400 p-5 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-honey-700">
            <Award className="w-4 h-4 text-honey-600" />
            <span>Unit Selesai · {unitCode}</span>
          </div>

          <PandaMascot
            mood="happy"
            size="lg"
            interactive={true}
            showSpeechBubble={true}
            customSpeech={{
              id: 'unit-celebrate',
              hanzi: '太棒了！你通过了！',
              pinyin: 'Tài bàng le! Nǐ tōngguò le!',
              meaningId: 'Luar biasa! Kamu berhasil menuntaskan unit ini!',
            }}
          />

          <h2 className="text-xl font-extrabold text-ink-900 pt-1">
            {unitTitle}
          </h2>
          <p className="text-xs text-ink-500">
            Semua kosakata baru otomatis masuk ke jadwal Review Harian (SM-2).
          </p>
        </div>

        {/* Summary Metrics Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white border-2 border-bamboo-300 p-3 text-center">
            <Zap className="w-5 h-5 text-bamboo-500 fill-bamboo-400 mx-auto" />
            <p className="font-display text-xl font-extrabold text-ink-900 tabular-nums mt-1">
              +{summary.totalXpEarned}
            </p>
            <p className="text-[11px] font-semibold text-ink-500">XP Didapat</p>
          </div>

          <div className="rounded-2xl bg-white border-2 border-honey-300 p-3 text-center">
            <Target className="w-5 h-5 text-honey-600 mx-auto" />
            <p className="font-display text-xl font-extrabold text-ink-900 tabular-nums mt-1">
              {summary.accuracyPercent}%
            </p>
            <p className="text-[11px] font-semibold text-ink-500">
              {summary.correctCount}/{summary.totalQuestions} Benar
            </p>
          </div>

          <div className="rounded-2xl bg-white border-2 border-cream-300 p-3 text-center">
            <Layers className="w-5 h-5 text-bamboo-600 mx-auto" />
            <p className="font-display text-xl font-extrabold text-ink-900 tabular-nums mt-1">
              {summary.srsCardsQueued}
            </p>
            <p className="text-[11px] font-semibold text-ink-500">Kartu SRS</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2.5">
        <TactileButton variant="bamboo" size="lg" fullWidth onClick={onContinuePath}>
          Lanjut ke Jalur Belajar
        </TactileButton>
        <TactileButton variant="cream" size="md" fullWidth onClick={onOpenReview}>
          Uji Memori di Review Harian
        </TactileButton>
      </div>
    </motion.div>
  );
};
