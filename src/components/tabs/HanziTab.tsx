import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  Lightbulb,
  PenTool,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useUserData } from '../../context/UserDataContext';
import { MOOD_DESCRIPTORS } from '../../data/mascotData';
import { SAMPLE_UNITS } from '../../data/units';
import { HanziBankEntry, MascotGreeting, PandaMood } from '../../types/app';
import { playMandarinAudio, stopAllAudio } from '../../utils/audioPlayer';
import {
  entryToSrsVocab,
  getUnlockedHanziEntries,
  qualityFromStrokePractice,
} from '../../utils/hanziHelpers';
import {
  StrokeOrderCanvas,
  StrokePracticeResult,
} from '../hanzi/StrokeOrderCanvas';
import { PandaMascot, PandaMiniAvatar } from '../mascot/PandaMascot';

interface HanziTabProps {
  mood: PandaMood;
  onChangeMood: (mood: PandaMood) => void;
}

type MasteryFilter = 'Semua' | 'Baru' | 'Dipelajari' | 'Dikuasai';

const MASTERY_FILTERS: MasteryFilter[] = ['Semua', 'Baru', 'Dipelajari', 'Dikuasai'];

function getMasteryStyle(mastery: HanziBankEntry['mastery']): {
  badgeClass: string;
  tileBorder: string;
  label: string;
} {
  if (mastery === 'Dikuasai') {
    return {
      badgeClass: 'text-bamboo-700 bg-bamboo-50 border-bamboo-300',
      tileBorder: 'border-bamboo-400 bg-bamboo-50/30',
      label: 'Dikuasai',
    };
  }
  if (mastery === 'Dipelajari') {
    return {
      badgeClass: 'text-honey-800 bg-honey-50 border-honey-300',
      tileBorder: 'border-honey-400 bg-honey-50/30',
      label: 'Dipelajari',
    };
  }
  return {
    badgeClass: 'text-ink-600 bg-cream-100 border-cream-300',
    tileBorder: 'border-cream-300 bg-white',
    label: 'Baru',
  };
}

export const HanziTab: React.FC<HanziTabProps> = ({ mood, onChangeMood }) => {
  const { srsItems, recordSrsReview, awardXp } = useUserData();
  const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('Semua');
  const [activeChar, setActiveChar] = useState<string | null>(null);
  const [modalMood, setModalMood] = useState<PandaMood>('artist');
  const [practiceBanner, setPracticeBanner] = useState<string | null>(null);
  const [speechOverride, setSpeechOverride] = useState<MascotGreeting | null>(
    MOOD_DESCRIPTORS.find((m) => m.mood === 'artist')?.sampleSpeech ?? null
  );

  const allEntries = useMemo(
    () => getUnlockedHanziEntries(SAMPLE_UNITS, srsItems),
    [srsItems]
  );

  const masteryCounts = useMemo(() => {
    const counts = { Baru: 0, Dipelajari: 0, Dikuasai: 0 };
    for (const entry of allEntries) {
      counts[entry.mastery] += 1;
    }
    return counts;
  }, [allEntries]);

  const visibleEntries = useMemo(() => {
    if (masteryFilter === 'Semua') return allEntries;
    return allEntries.filter((e) => e.mastery === masteryFilter);
  }, [allEntries, masteryFilter]);

  const activeEntry = useMemo(
    () => allEntries.find((e) => e.character === activeChar) ?? null,
    [allEntries, activeChar]
  );

  const handleOpenDetail = (entry: HanziBankEntry) => {
    setActiveChar(entry.character);
    setModalMood('artist');
    setPracticeBanner(null);
    if (mood !== 'artist') {
      onChangeMood('artist');
    }
  };

  const handleCloseDetail = () => {
    stopAllAudio();
    setActiveChar(null);
    setPracticeBanner(null);
  };

  const handleModalPracticeComplete = (result: StrokePracticeResult) => {
    if (!activeEntry) return;
    const quality = qualityFromStrokePractice(result.totalMistakes, result.totalStrokes);
    recordSrsReview(entryToSrsVocab(activeEntry), activeEntry.unitId, quality);
    awardXp(5);
    setModalMood('happy');
    onChangeMood('happy');
    setPracticeBanner(
      result.totalMistakes === 0
        ? `Sempurna! Goresan ${result.character} tersimpan ke progres SRS (+5 XP).`
        : `Mantap! Latihan goresan ${result.character} dicatat ke SRS (+5 XP).`
    );
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Artist Mode Bao Laoshi Stage */}
      <section className="rounded-3xl bg-cream-100 border-2 border-cream-300 px-4 pt-4 pb-5 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-xl font-extrabold text-ink-900">Hanzi Bank</h1>
          <span className="text-xs font-semibold text-ink-500 tabular-nums">
            {allEntries.length} Karakter Terbuka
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

        {/* Quiet Tabular Mastery Overview */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-cream-300/80 text-center tabular-nums">
          <div>
            <p className="text-lg font-extrabold text-ink-900 leading-none">
              {masteryCounts.Baru}
            </p>
            <p className="text-[11px] font-semibold text-ink-500 mt-1">Baru</p>
          </div>
          <div className="border-x border-cream-300/80">
            <p className="text-lg font-extrabold text-honey-700 leading-none">
              {masteryCounts.Dipelajari}
            </p>
            <p className="text-[11px] font-semibold text-ink-500 mt-1">Dipelajari</p>
          </div>
          <div>
            <p className="text-lg font-extrabold text-bamboo-700 leading-none">
              {masteryCounts.Dikuasai}
            </p>
            <p className="text-[11px] font-semibold text-ink-500 mt-1">Dikuasai</p>
          </div>
        </div>
      </section>

      {/* Interactive Mastery Filter Bar */}
      <section aria-label="Galeri karakter Hanzi" className="space-y-3">
        <div className="flex items-baseline justify-between px-1">
          <h2 className="text-base font-extrabold text-ink-900">
            Koleksi Goresan &amp; Radikal
          </h2>
          <span className="text-xs font-medium text-ink-500">
            Ketuk kartu untuk latihan tulis
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Filter tingkat penguasaan Hanzi"
          className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-cream-100 border border-cream-300"
        >
          {MASTERY_FILTERS.map((filter) => {
            const isActive = masteryFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setMasteryFilter(filter)}
                className={`min-h-[36px] px-1.5 rounded-xl text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  isActive
                    ? 'bg-white text-bamboo-700 border border-bamboo-300 shadow-xs'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        {/* Hanzi Bank Grid */}
        {visibleEntries.length === 0 ? (
          <div className="rounded-3xl bg-white border-2 border-cream-300 p-6 text-center space-y-1.5">
            <p className="text-sm font-extrabold text-ink-900">
              Belum ada karakter berstatus “{masteryFilter}”
            </p>
            <p className="text-xs text-ink-500 leading-relaxed">
              Latih goresan karakter di Hanzi Bank atau selesaikan Review Harian untuk menaikkan tingkat penguasaanmu.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {visibleEntries.map((entry) => {
              const style = getMasteryStyle(entry.mastery);
              return (
                <button
                  key={entry.character}
                  type="button"
                  onClick={() => handleOpenDetail(entry)}
                  aria-label={`Buka detail karakter ${entry.character} (${entry.pinyin}, ${entry.meaningId}, status ${entry.mastery})`}
                  className={`rounded-3xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] p-3 flex flex-col items-center justify-between gap-1.5 text-center transition-all cursor-pointer hover:bg-cream-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bamboo-500 ${style.tileBorder}`}
                >
                  <div className="w-full flex items-center justify-between text-[10px] font-bold text-ink-500 tabular-nums">
                    <span>{entry.strokes}g</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold leading-none ${style.badgeClass}`}
                    >
                      {style.label}
                    </span>
                  </div>

                  <span className="font-hanzi text-3xl font-bold text-ink-900 leading-tight py-0.5">
                    {entry.character}
                  </span>

                  <div className="w-full min-w-0">
                    <p className="text-xs font-extrabold text-bamboo-700 truncate">
                      {entry.pinyin}
                    </p>
                    <p className="text-[11px] font-medium text-ink-500 truncate">
                      {entry.meaningId}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Hanzi Detail & Stroke Practice Modal (portaled above LaoshiFab) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {activeEntry && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="hanzi-detail-title"
                className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center"
              >
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={handleCloseDetail}
                  className="fixed inset-0 bg-ink-900/55"
                />

                {/* Detail Sheet */}
                <motion.div
                  initial={{ y: 40, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 40, opacity: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="relative z-10 w-full max-w-[430px] max-h-[90dvh] bg-cream-50 rounded-t-3xl sm:rounded-3xl border-2 border-cream-300 shadow-2xl flex flex-col overflow-hidden"
                >
                  {/* Modal Header */}
                  <div className="px-4 py-3.5 bg-white border-b border-cream-300 flex items-center justify-between gap-2.5 shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-cream-100 border border-cream-300 flex items-center justify-center font-hanzi text-2xl font-bold text-ink-900 shrink-0">
                        {activeEntry.character}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h2
                            id="hanzi-detail-title"
                            className="text-base font-extrabold text-ink-900 truncate"
                          >
                            {activeEntry.pinyin} — {activeEntry.meaningId}
                          </h2>
                          <span
                            className={`px-1.5 py-0.5 rounded-md border text-[10px] font-extrabold leading-none shrink-0 ${getMasteryStyle(activeEntry.mastery).badgeClass}`}
                          >
                            {activeEntry.mastery}
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-ink-500 truncate mt-0.5">
                          {activeEntry.toneLabel} · {activeEntry.strokes} Goresan
                        </p>
                      </div>
                    </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void playMandarinAudio(activeEntry.character)}
                    aria-label={`Dengarkan pengucapan ${activeEntry.character}`}
                    className="w-10 h-10 rounded-xl bg-bamboo-50 border border-bamboo-300 flex items-center justify-center text-bamboo-600 hover:bg-bamboo-100 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseDetail}
                    aria-label="Tutup detail Hanzi"
                    className="w-10 h-10 rounded-xl bg-cream-100 hover:bg-cream-200 flex items-center justify-center text-ink-700 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Modal Content */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                {/* Live Bao Laoshi Artist Coach Strip */}
                <div className="rounded-2xl bg-cream-100 border border-cream-300 px-3.5 py-2.5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-white border border-bamboo-300 flex items-center justify-center shrink-0">
                    <PandaMiniAvatar size={34} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-ink-900 flex items-center gap-1.5">
                      <PenTool className="w-3.5 h-3.5 text-bamboo-600 shrink-0" />
                      <span>
                        {modalMood === 'happy'
                          ? 'Bao Laoshi bangga! Goresanmu mantap!'
                          : modalMood === 'sad'
                            ? 'Ups! Cek arah goresan lalu coba lagi ya.'
                            : 'Mode Seniman · Demo & Latihan Tulis'}
                      </span>
                    </p>
                    <p className="text-[11px] font-medium text-ink-500 mt-0.5">
                      Selesaikan latihan tulis untuk menaikkan penguasaan SRS +5 XP.
                    </p>
                  </div>
                </div>

                {practiceBanner && (
                  <div
                    role="status"
                    className="rounded-2xl bg-bamboo-50 border border-bamboo-400 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-bamboo-700"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{practiceBanner}</span>
                  </div>
                )}

                {/* StrokeOrderCanvas (Demo + Practice) */}
                <div className="rounded-3xl bg-white border-2 border-cream-300 p-4">
                  <StrokeOrderCanvas
                    character={activeEntry.character}
                    initialMode="demo"
                    size={220}
                    expectedStrokes={activeEntry.strokes}
                    onMoodChange={setModalMood}
                    onPracticeComplete={handleModalPracticeComplete}
                  />
                </div>

                {/* Radical & Phonetic Decomposition */}
                <section className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3">
                  <h3 className="text-xs font-extrabold text-ink-900 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-bamboo-600" />
                    <span>Pemecahan Radikal &amp; Fonetik</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-2xl bg-cream-50 border border-cream-300 p-3">
                      <p className="font-semibold text-ink-500">Radikal Inti</p>
                      <p className="font-bold text-ink-900 mt-1 leading-snug">
                        {activeEntry.radical}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-cream-50 border border-cream-300 p-3">
                      <p className="font-semibold text-ink-500">Komponen Fonetik</p>
                      <p className="font-bold text-ink-900 mt-1 leading-snug">
                        {activeEntry.phoneticComponent}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Visual Mnemonic Story */}
                <section className="rounded-3xl bg-honey-50 border-2 border-honey-200 p-4 space-y-1.5">
                  <h3 className="text-xs font-extrabold text-honey-800 flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-honey-600 shrink-0" />
                    <span>Cerita Mnemonic (Jembatan Keledai)</span>
                  </h3>
                  <p className="text-xs text-ink-700 leading-relaxed">
                    {activeEntry.mnemonic}
                  </p>
                </section>

                {/* Compound Words Examples */}
                <section className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-2.5">
                  <h3 className="text-xs font-extrabold text-ink-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-bamboo-600" />
                    <span>Contoh Kata Majemuk</span>
                  </h3>
                  <div className="divide-y divide-cream-200">
                    {activeEntry.compounds.map((comp) => (
                      <div
                        key={comp.hanzi}
                        className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-hanzi text-base font-bold text-ink-900">
                            {comp.hanzi}
                          </p>
                          <p className="text-xs text-ink-600 truncate">
                            <span className="font-bold text-bamboo-700">
                              {comp.pinyin}
                            </span>{' '}
                            · {comp.meaningId}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void playMandarinAudio(comp.hanzi)}
                          aria-label={`Dengarkan kata majemuk ${comp.hanzi}`}
                          className="w-9 h-9 rounded-xl bg-cream-50 border border-cream-300 flex items-center justify-center text-bamboo-600 shrink-0 cursor-pointer hover:bg-bamboo-50"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
