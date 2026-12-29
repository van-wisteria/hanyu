import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Layers,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useUserData } from '../../context/UserDataContext';
import { MOOD_DESCRIPTORS } from '../../data/mascotData';
import { MascotGreeting, PandaMood, SrsQuality } from '../../types/app';
import { playMandarinAudio, stopAllAudio } from '../../utils/audioPlayer';
import {
  ReviewSessionFilter,
  buildCombinedReviewQueue,
  qualityFromStrokePractice,
} from '../../utils/hanziHelpers';
import {
  calculateNextReview,
  formatIntervalLabel,
  getDueItems,
  getMasteryLabel,
} from '../../utils/srsEngine';
import {
  StrokeOrderCanvas,
  StrokePracticeResult,
} from '../hanzi/StrokeOrderCanvas';
import { PandaMascot } from '../mascot/PandaMascot';
import { MandarinText } from '../ui/MandarinText';
import { TactileButton } from '../ui/TactileButton';

interface ReviewTabProps {
  mood: PandaMood;
  onChangeMood: (mood: PandaMood) => void;
}

const RATING_BUTTONS: {
  quality: SrsQuality;
  label: string;
  xp: number;
  variant: 'coral' | 'cream' | 'honey' | 'bamboo';
  mood: PandaMood;
}[] = [
  { quality: 1, label: 'Ulangi', xp: 0, variant: 'coral', mood: 'sad' },
  { quality: 3, label: 'Susah', xp: 5, variant: 'cream', mood: 'thinking' },
  { quality: 4, label: 'Baik', xp: 8, variant: 'honey', mood: 'happy' },
  { quality: 5, label: 'Mudah', xp: 10, variant: 'bamboo', mood: 'happy' },
];

const DRILL_FILTERS: { id: ReviewSessionFilter; label: string }[] = [
  { id: 'mixed', label: 'Campuran' },
  { id: 'flashcard', label: 'Kartu Hafalan' },
  { id: 'stroke', label: 'Tulis Hanzi' },
];

export const ReviewTab: React.FC<ReviewTabProps> = ({ mood, onChangeMood }) => {
  const { srsItems, recordSrsReview, awardXp } = useUserData();
  const [drillFilter, setDrillFilter] = useState<ReviewSessionFilter>('mixed');
  const [isRevealed, setIsRevealed] = useState(false);
  const [strokeCompletion, setStrokeCompletion] = useState<{
    result: StrokePracticeResult;
    suggestedQuality: SrsQuality;
  } | null>(null);
  const [reviewedTodayCount, setReviewedTodayCount] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [speechOverride, setSpeechOverride] = useState<MascotGreeting | null>(
    MOOD_DESCRIPTORS.find((m) => m.mood === mood)?.sampleSpeech ?? null
  );

  const dueItems = useMemo(() => getDueItems(srsItems), [srsItems]);
  const reviewQueue = useMemo(
    () => buildCombinedReviewQueue(dueItems, drillFilter, reviewedTodayCount),
    [dueItems, drillFilter, reviewedTodayCount]
  );

  const activeStep = reviewQueue[0] ?? null;
  const activeCard = activeStep?.item ?? null;

  const handleSelectMood = (nextMood: PandaMood) => {
    onChangeMood(nextMood);
    const descriptor = MOOD_DESCRIPTORS.find((m) => m.mood === nextMood);
    if (descriptor) setSpeechOverride(descriptor.sampleSpeech);
  };

  const handleSwitchFilter = (nextFilter: ReviewSessionFilter) => {
    stopAllAudio();
    setDrillFilter(nextFilter);
    setIsRevealed(false);
    setStrokeCompletion(null);
    if (nextFilter === 'stroke') {
      handleSelectMood('artist');
    } else {
      handleSelectMood('thinking');
    }
  };

  const handleGrade = (btn: (typeof RATING_BUTTONS)[number]) => {
    if (!activeCard) return;
    stopAllAudio();
    const updated = recordSrsReview(activeCard, activeCard.unitId, btn.quality);
    if (btn.xp > 0) {
      awardXp(btn.xp);
    }
    handleSelectMood(btn.mood);
    setIsRevealed(false);
    setStrokeCompletion(null);
    setReviewedTodayCount((c) => c + 1);
    setLastFeedback(
      `${activeCard.hanzi} dijadwalkan ulang: ${formatIntervalLabel(updated.interval)} (Ease ${updated.easeFactor.toFixed(2)})${btn.xp > 0 ? ` · +${btn.xp} XP` : ''}`
    );
  };

  const handleStrokeDrillComplete = (result: StrokePracticeResult) => {
    const suggestedQuality = qualityFromStrokePractice(
      result.totalMistakes,
      result.totalStrokes
    );
    setStrokeCompletion({ result, suggestedQuality });
    handleSelectMood('happy');
  };

  const handleSaveStrokeGrade = (quality: SrsQuality) => {
    const matchedBtn =
      RATING_BUTTONS.find((b) => b.quality === quality) ?? RATING_BUTTONS[2];
    handleGrade(matchedBtn);
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Header & Mascot Stage */}
      <section className="rounded-3xl bg-cream-100 border-2 border-cream-300 px-4 pt-4 pb-5 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-xl font-extrabold text-ink-900">Review Harian</h1>
          <span className="text-xs font-semibold text-ink-500 tabular-nums">
            {dueItems.length} Jatuh Tempo · {reviewedTodayCount} Selesai
          </span>
        </div>

        <PandaMascot
          mood={mood}
          size="md"
          interactive={true}
          customSpeech={speechOverride}
          showSpeechBubble={true}
          onTap={(greeting) => setSpeechOverride(greeting)}
        />

        {/* Combined Rapid-Fire Session Filter */}
        <div
          role="tablist"
          aria-label="Mode sesi latihan kilat SRS"
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/80 border border-cream-300"
        >
          {DRILL_FILTERS.map((tab) => {
            const isActive = drillFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSwitchFilter(tab.id)}
                className={`min-h-[36px] px-2 rounded-xl text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  isActive
                    ? 'bg-bamboo-500 text-white border border-bamboo-600'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {lastFeedback && (
        <div
          role="status"
          className="rounded-2xl bg-bamboo-50 border border-bamboo-300 px-3.5 py-2.5 text-xs font-semibold text-bamboo-700"
        >
          {lastFeedback}
        </div>
      )}

      {/* Active Combined SRS Review Step (Flashcard OR Hanzi Stroke Drill) */}
      {activeStep && activeCard ? (
        <section className="rounded-3xl bg-white border-2 border-cream-300 p-5 space-y-4">
          {/* Card Header Meta */}
          <div className="flex items-center justify-between text-xs text-ink-500 font-semibold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-bamboo-700 font-extrabold">
              {activeStep.mode === 'stroke' ? (
                <>
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Latihan Goresan SRS</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5" />
                  <span>Kartu Hafalan SM-2</span>
                </>
              )}
            </span>
            <span>
              {getMasteryLabel(activeCard)} · Sisa {reviewQueue.length}
            </span>
          </div>

          {activeStep.mode === 'flashcard' ? (
            /* MODE 1: SM-2 FLASHCARD RECALL */
            <>
              <div className="py-5 px-4 rounded-2xl bg-cream-50 border border-cream-300 text-center space-y-3">
                <div className="flex items-center justify-center gap-3">
                  <MandarinText
                    hanzi={activeCard.hanzi}
                    pinyin={activeCard.pinyin}
                    meaningId={activeCard.meaningId}
                    modeOverride={isRevealed ? 'always_show' : 'hanzi_only'}
                    size="xl"
                    align="center"
                  />
                </div>

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => void playMandarinAudio(activeCard.hanzi)}
                    aria-label={`Putar pengucapan ${activeCard.hanzi}`}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white border border-cream-300 inline-flex items-center gap-1.5 text-xs font-bold text-bamboo-600 cursor-pointer hover:bg-bamboo-50"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Dengarkan Audio</span>
                  </button>
                </div>

                {isRevealed ? (
                  <div className="pt-3 border-t border-cream-200 space-y-1.5 text-center">
                    <p className="text-base font-extrabold text-ink-900">
                      {activeCard.meaningId}
                    </p>
                    {activeCard.radical && (
                      <p className="text-xs text-ink-500">
                        Radikal: {activeCard.radical} · Fonetik:{' '}
                        {activeCard.phoneticComponent}
                      </p>
                    )}
                    {activeCard.mnemonic && (
                      <p className="text-xs text-ink-600 leading-relaxed pt-1">
                        {activeCard.mnemonic}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs font-medium text-ink-500">
                    Ingat arti &amp; nadanya, lalu buka jawaban untuk menilai ingatanmu.
                  </p>
                )}
              </div>

              {!isRevealed ? (
                <TactileButton
                  variant="bamboo"
                  size="lg"
                  fullWidth
                  onClick={() => setIsRevealed(true)}
                >
                  Buka Jawaban
                </TactileButton>
              ) : (
                <div className="space-y-2 text-center">
                  <p className="text-xs font-semibold text-ink-500">
                    Seberapa mudah kamu mengingat kartu ini?
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {RATING_BUTTONS.map((btn) => {
                      const preview = calculateNextReview(activeCard, btn.quality);
                      return (
                        <TactileButton
                          key={btn.quality}
                          variant={btn.variant}
                          size="sm"
                          onClick={() => handleGrade(btn)}
                          className="px-1.5 flex-col gap-0.5 py-2 min-h-[54px]"
                        >
                          <span className="text-xs font-extrabold">{btn.label}</span>
                          <span className="text-[10px] opacity-80 font-semibold leading-none">
                            {formatIntervalLabel(preview.interval)}
                          </span>
                        </TactileButton>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* MODE 2: HANZI STROKE DRILL INSIDE SRS REVIEW */
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-honey-50 border border-honey-200 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-honey-800">
                    Tulis karakter untuk arti:
                  </p>
                  <p className="text-base font-extrabold text-ink-900 mt-0.5 truncate">
                    “{activeCard.meaningId}” ({activeCard.pinyin})
                  </p>
                  {activeCard.radical && (
                    <p className="text-[11px] font-medium text-ink-600 mt-0.5 truncate">
                      Radikal: {activeCard.radical}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void playMandarinAudio(activeCard.hanzi)}
                  aria-label={`Dengarkan pengucapan ${activeCard.hanzi}`}
                  className="w-10 h-10 rounded-xl bg-white border border-honey-300 flex items-center justify-center text-bamboo-600 shrink-0 cursor-pointer hover:bg-bamboo-50"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              <StrokeOrderCanvas
                key={activeStep.stepId}
                character={activeStep.practiceChar}
                initialMode="practice"
                size={220}
                compact
                onMoodChange={handleSelectMood}
                onPracticeComplete={handleStrokeDrillComplete}
              />

              {strokeCompletion ? (
                <div className="rounded-2xl bg-bamboo-50 border-2 border-bamboo-400 p-3.5 space-y-3">
                  <div className="flex items-start gap-2 text-xs text-bamboo-800">
                    <Sparkles className="w-4 h-4 text-bamboo-600 shrink-0 mt-0.5" />
                    <p className="font-bold leading-relaxed">
                      Goresan {strokeCompletion.result.character} selesai ({strokeCompletion.result.totalMistakes} koreksi)! Simpan hasil ke jadwal SM-2:
                    </p>
                  </div>
                  <TactileButton
                    variant="bamboo"
                    size="md"
                    fullWidth
                    onClick={() =>
                      handleSaveStrokeGrade(strokeCompletion.suggestedQuality)
                    }
                  >
                    Simpan Hasil &amp; Lanjut (
                    {RATING_BUTTONS.find(
                      (b) => b.quality === strokeCompletion.suggestedQuality
                    )?.label ?? 'Baik'}
                    )
                  </TactileButton>
                </div>
              ) : (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => handleGrade(RATING_BUTTONS[0])}
                    className="text-xs font-bold text-ink-500 hover:text-coral-600 underline underline-offset-2 cursor-pointer"
                  >
                    Lupa cara tulisnya — tandai Ulangi
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        /* All Caught Up State */
        <section className="rounded-3xl bg-white border-2 border-bamboo-300 p-5 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-bamboo-500 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-ink-900">
              Semua Review Hari Ini Selesai!
            </h2>
            <p className="text-xs text-ink-500 leading-relaxed">
              Algoritma SM-2 telah menjadwalkan ulang seluruh kartu hafalan dan latihan goresanmu. Selesaikan unit baru di tab Belajar untuk menambah dek SRS.
            </p>
          </div>
          {srsItems.length > 0 && (
            <div className="pt-1">
              <TactileButton
                variant="honey"
                size="md"
                fullWidth
                onClick={() => {
                  // Re-queue up to 3 cards for a bonus combined review session
                  const targets = srsItems.slice(0, 3);
                  targets.forEach((item) => recordSrsReview(item, item.unitId, 1));
                  setLastFeedback(
                    `${targets.length} kartu diaktifkan kembali untuk sesi latihan kilat bonus!`
                  );
                }}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Mulai Sesi Latihan Bonus ({Math.min(3, srsItems.length)} Kartu)</span>
              </TactileButton>
            </div>
          )}
        </section>
      )}

      {/* Upcoming SRS Deck Schedule */}
      {srsItems.length > 0 && (
        <section
          aria-label="Jadwal dek SRS"
          className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3"
        >
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-extrabold text-ink-900">
              Jadwal Dek SM-2 ({srsItems.length})
            </h2>
            <span className="text-[11px] font-semibold text-ink-500">
              Interval &amp; Penguasaan
            </span>
          </div>
          <div className="divide-y divide-cream-200">
            {srsItems.slice(0, 8).map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-hanzi text-xl font-bold text-ink-900 w-10 text-center shrink-0">
                    {item.hanzi}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink-900 truncate">
                      {item.pinyin} — {item.meaningId}
                    </p>
                    <p className="text-[11px] text-ink-500 tabular-nums">
                      {getMasteryLabel(item)} · Ease {item.easeFactor.toFixed(2)} ·{' '}
                      {formatIntervalLabel(item.interval)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void playMandarinAudio(item.hanzi)}
                  aria-label={`Dengarkan ${item.hanzi}`}
                  className="w-9 h-9 rounded-xl bg-cream-50 border border-cream-300 flex items-center justify-center text-bamboo-600 shrink-0 cursor-pointer hover:bg-bamboo-50"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
