import React, { useCallback, useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  PenTool,
  Play,
  RotateCcw,
} from 'lucide-react';
import { PandaMood } from '../../types/app';
import { isValidSingleCjkChar } from '../../utils/hanziHelpers';

export type StrokeCanvasMode = 'demo' | 'practice';

export interface StrokePracticeResult {
  character: string;
  totalMistakes: number;
  totalStrokes: number;
}

export interface StrokeOrderCanvasProps {
  character: string;
  initialMode?: StrokeCanvasMode;
  size?: number;
  expectedStrokes?: number;
  locked?: boolean;
  compact?: boolean;
  onMoodChange?: (mood: PandaMood) => void;
  onPracticeComplete?: (result: StrokePracticeResult) => void;
  onModeChange?: (mode: StrokeCanvasMode) => void;
}

interface HanziCharJson {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
}

const charDataMemoryCache = new Map<string, HanziCharJson>();

async function loadHanziCharacterData(char: string): Promise<HanziCharJson> {
  const cached = charDataMemoryCache.get(char);
  if (cached) return cached;

  if (isValidSingleCjkChar(char)) {
    try {
      const localRes = await fetch(`/api/hanzi-data/${encodeURIComponent(char)}`);
      if (localRes.ok) {
        const json = (await localRes.json()) as HanziCharJson;
        if (json && Array.isArray(json.strokes) && json.strokes.length > 0) {
          charDataMemoryCache.set(char, json);
          return json;
        }
      }
    } catch {
      // Fallback to CDN below if local route is unreachable
    }
  }

  const cdnRes = await fetch(
    `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${encodeURIComponent(char)}.json`
  );
  if (!cdnRes.ok) {
    throw new Error(`Data goresan untuk karakter "${char}" tidak ditemukan.`);
  }
  const cdnJson = (await cdnRes.json()) as HanziCharJson;
  charDataMemoryCache.set(char, cdnJson);
  return cdnJson;
}

export const StrokeOrderCanvas: React.FC<StrokeOrderCanvasProps> = ({
  character,
  initialMode = 'practice',
  size = 228,
  expectedStrokes = 0,
  locked = false,
  compact = false,
  onMoodChange,
  onPracticeComplete,
  onModeChange,
}) => {
  const safeChar = isValidSingleCjkChar(character) ? character : '好';

  const [mode, setMode] = useState<StrokeCanvasMode>(initialMode);
  const [showOutline, setShowOutline] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAnimatingDemo, setIsAnimatingDemo] = useState(false);

  const [totalStrokes, setTotalStrokes] = useState<number>(expectedStrokes);
  const [completedStrokes, setCompletedStrokes] = useState(0);
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    initialMode === 'demo'
      ? 'Perhatikan urutan dan arah goresan karakter ini.'
      : 'Tarik jari atau kursor mengikuti urutan goresan yang benar.'
  );
  const [statusTone, setStatusTone] = useState<'neutral' | 'success' | 'error'>('neutral');

  const mountRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);
  const sessionRef = useRef(0);
  const moodTimerRef = useRef<number | null>(null);
  const onMoodChangeRef = useRef(onMoodChange);
  const onPracticeCompleteRef = useRef(onPracticeComplete);
  onMoodChangeRef.current = onMoodChange;
  onPracticeCompleteRef.current = onPracticeComplete;

  const scheduleMoodReset = useCallback((nextMood: PandaMood, delayMs: number) => {
    if (moodTimerRef.current) {
      window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = null;
    }
    moodTimerRef.current = window.setTimeout(() => {
      onMoodChangeRef.current?.(nextMood);
      moodTimerRef.current = null;
    }, delayMs);
  }, []);

  const startDemoAnimation = useCallback((writer: HanziWriter, activeSession: number) => {
    writer.cancelQuiz();
    writer.showOutline();
    writer.hideCharacter();
    setIsAnimatingDemo(true);
    setStatusTone('neutral');
    setStatusMessage('Memutar animasi urutan goresan (radikal berwarna hijau)...');
    onMoodChangeRef.current?.('artist');

    void writer.animateCharacter({
      onComplete: () => {
        if (sessionRef.current !== activeSession) return;
        setIsAnimatingDemo(false);
        setStatusTone('success');
        setStatusMessage('Animasi selesai! Coba beralih ke Latihan Menulis.');
      },
    });
  }, []);

  const startQuizMode = useCallback(
    (
      writer: HanziWriter,
      activeSession: number,
      strokeTotal: number,
      outlineVisible: boolean
    ) => {
      writer.cancelQuiz();
      writer.hideCharacter();
      if (outlineVisible) {
        writer.showOutline();
      } else {
        writer.hideOutline();
      }

      setCompletedStrokes(0);
      setTotalMistakes(0);
      setIsCompleted(false);
      setIsAnimatingDemo(false);
      setStatusTone('neutral');
      setStatusMessage('Mulai tulis goresan pertama di dalam kotak panduan.');
      onMoodChangeRef.current?.('artist');

      void writer.quiz({
        leniency: 1.25,
        showHintAfterMisses: 2,
        highlightOnComplete: true,
        acceptBackwardsStrokes: false,
        onCorrectStroke: (strokeData) => {
          if (sessionRef.current !== activeSession) return;
          const doneCount = strokeData.strokeNum + 1;
          setCompletedStrokes(doneCount);
          setTotalMistakes(strokeData.totalMistakes);
          setStatusTone('success');
          if (strokeData.strokesRemaining > 0) {
            setStatusMessage(
              `Bagus! Goresan ${doneCount} tepat — sisa ${strokeData.strokesRemaining} goresan lagi.`
            );
            onMoodChangeRef.current?.('happy');
            scheduleMoodReset('artist', 800);
          }
        },
        onMistake: (strokeData) => {
          if (sessionRef.current !== activeSession) return;
          setTotalMistakes(strokeData.totalMistakes);
          setStatusTone('error');
          setStatusMessage(
            strokeData.isBackwards
              ? 'Arah goresan terbalik! Coba tarik dari arah berlawanan.'
              : 'Urutan atau jalur goresan belum tepat. Ikuti kilatan panduan emas!'
          );
          onMoodChangeRef.current?.('sad');
          scheduleMoodReset('artist', 1200);
        },
        onComplete: (summary) => {
          if (sessionRef.current !== activeSession) return;
          const finalTotal = strokeTotal || expectedStrokes || 1;
          setCompletedStrokes(finalTotal);
          setTotalMistakes(summary.totalMistakes);
          setIsCompleted(true);
          setStatusTone('success');
          setStatusMessage(
            summary.totalMistakes === 0
              ? `Sempurna! Karakter ${summary.character} selesai tanpa kesalahan!`
              : `Hebat! Karakter ${summary.character} selesai (${summary.totalMistakes} koreksi).`
          );
          if (moodTimerRef.current) {
            window.clearTimeout(moodTimerRef.current);
            moodTimerRef.current = null;
          }
          onMoodChangeRef.current?.('happy');
          onPracticeCompleteRef.current?.({
            character: summary.character,
            totalMistakes: summary.totalMistakes,
            totalStrokes: finalTotal,
          });
        },
      });
    },
    [expectedStrokes, scheduleMoodReset]
  );

  // Reset mode when character changes
  useEffect(() => {
    setMode(initialMode);
  }, [safeChar, initialMode]);

  // Mount & initialize HanziWriter whenever character or size changes
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    sessionRef.current += 1;
    const currentSession = sessionRef.current;

    if (moodTimerRef.current) {
      window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = null;
    }

    container.innerHTML = '';
    writerRef.current = null;
    setIsLoading(true);
    setLoadError(null);
    setCompletedStrokes(0);
    setTotalMistakes(0);
    setIsCompleted(false);

    let loadedStrokeCount = expectedStrokes;

    const writer = HanziWriter.create(container, safeChar, {
      width: size,
      height: size,
      padding: 16,
      renderer: 'svg',
      showOutline: true,
      showCharacter: false,
      strokeColor: '#1F2B24',
      radicalColor: '#2E8B57',
      outlineColor: '#D9CEB8',
      drawingColor: '#1F2B24',
      highlightColor: '#F2B830',
      highlightCompleteColor: '#2E8B57',
      strokeAnimationSpeed: 1.15,
      delayBetweenStrokes: 260,
      drawingWidth: 16,
      charDataLoader: (char, onLoad, onError) => {
        loadHanziCharacterData(char)
          .then((data) => {
            if (sessionRef.current !== currentSession) return;
            loadedStrokeCount = data.strokes.length;
            setTotalStrokes(data.strokes.length);
            onLoad(data);
          })
          .catch((err) => {
            if (sessionRef.current !== currentSession) return;
            onError(err);
          });
      },
      onLoadCharDataSuccess: () => {
        if (sessionRef.current !== currentSession) return;
        setIsLoading(false);
        setLoadError(null);
        if (mode === 'demo') {
          startDemoAnimation(writer, currentSession);
        } else if (!locked) {
          startQuizMode(writer, currentSession, loadedStrokeCount, showOutline);
        } else {
          writer.showCharacter();
        }
      },
      onLoadCharDataError: () => {
        if (sessionRef.current !== currentSession) return;
        setIsLoading(false);
        setLoadError('Gagal memuat panduan goresan Hanzi. Periksa koneksi lalu coba lagi.');
      },
    });

    writerRef.current = writer;

    return () => {
      sessionRef.current += 1;
      if (moodTimerRef.current) {
        window.clearTimeout(moodTimerRef.current);
        moodTimerRef.current = null;
      }
      try {
        writer.cancelQuiz();
      } catch {
        // ignore cancel errors during unmount
      }
      container.innerHTML = '';
      writerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeChar, size]);

  // Toggle outline live without resetting quiz progress
  useEffect(() => {
    const writer = writerRef.current;
    if (!writer || isLoading || loadError) return;
    if (showOutline) {
      writer.showOutline();
    } else {
      writer.hideOutline();
    }
  }, [showOutline, isLoading, loadError]);

  const handleSwitchMode = (nextMode: StrokeCanvasMode) => {
    setMode(nextMode);
    onModeChange?.(nextMode);
    const writer = writerRef.current;
    if (!writer || isLoading || loadError) return;
    const activeSession = sessionRef.current;
    if (nextMode === 'demo') {
      startDemoAnimation(writer, activeSession);
    } else if (!locked) {
      startQuizMode(writer, activeSession, totalStrokes, showOutline);
    }
  };

  const handleReplay = () => {
    const writer = writerRef.current;
    if (!writer || isLoading || loadError) return;
    const activeSession = sessionRef.current;
    if (mode === 'demo') {
      startDemoAnimation(writer, activeSession);
    } else if (!locked) {
      startQuizMode(writer, activeSession, totalStrokes, showOutline);
    }
  };

  const handlePeekNextStroke = () => {
    const writer = writerRef.current;
    if (!writer || isLoading || loadError || mode !== 'practice' || isCompleted) return;
    const targetStrokeIdx = Math.min(Math.max(0, totalStrokes - 1), completedStrokes);
    setStatusTone('neutral');
    setStatusMessage(`Petunjuk: perhatikan arah goresan ke-${targetStrokeIdx + 1}!`);
    void writer.animateStroke(targetStrokeIdx);
  };

  const progressPct =
    totalStrokes > 0 ? Math.min(100, Math.round((completedStrokes / totalStrokes) * 100)) : 0;

  return (
    <div
      data-testid="stroke-order-canvas"
      data-character={safeChar}
      data-mode={mode}
      data-status={
        isLoading ? 'loading' : loadError ? 'error' : isCompleted ? 'complete' : 'ready'
      }
      className="w-full space-y-3"
    >
      {/* Mode Switcher: Demo Animasi vs Latihan Menulis */}
      <div
        role="tablist"
        aria-label="Mode kanvas goresan Hanzi"
        className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-cream-100 border border-cream-300"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'demo'}
          onClick={() => handleSwitchMode('demo')}
          className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'demo'
              ? 'bg-white text-bamboo-700 border border-bamboo-300 shadow-xs'
              : 'text-ink-600 hover:text-ink-900'
          }`}
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
          <span>Mode Demo</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'practice'}
          onClick={() => handleSwitchMode('practice')}
          className={`min-h-[40px] px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'practice'
              ? 'bg-bamboo-500 text-white border border-bamboo-600 shadow-xs'
              : 'text-ink-600 hover:text-ink-900'
          }`}
        >
          <PenTool className="w-3.5 h-3.5 shrink-0" />
          <span>Latihan Menulis</span>
        </button>
      </div>

      {/* Calligraphy Paper Canvas with Traditional Tianzige (田) Grid */}
      <div className="flex flex-col items-center">
        <div
          style={{ width: size, height: size }}
          className={`relative rounded-3xl bg-cream-50 border-2 overflow-hidden shadow-inner touch-none select-none ${
            isCompleted
              ? 'border-bamboo-500 ring-4 ring-bamboo-400/25'
              : statusTone === 'error'
                ? 'border-coral-400'
                : 'border-cream-400'
          }`}
        >
          {/* Tianzige (田字格) Guide Lines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full pointer-events-none select-none text-cream-400/75"
          >
            <line
              x1="0"
              y1="50"
              x2="100"
              y2="50"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeDasharray="3 3"
            />
            <line
              x1="50"
              y1="0"
              x2="50"
              y2="100"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeDasharray="3 3"
            />
            <line
              x1="0"
              y1="0"
              x2="100"
              y2="100"
              stroke="currentColor"
              strokeWidth="0.5"
              strokeDasharray="2.5 3.5"
              opacity="0.65"
            />
            <line
              x1="100"
              y1="0"
              x2="0"
              y2="100"
              stroke="currentColor"
              strokeWidth="0.5"
              strokeDasharray="2.5 3.5"
              opacity="0.65"
            />
          </svg>

          {/* HanziWriter SVG Mount Point */}
          <div
            ref={mountRef}
            aria-label={`Kanvas goresan karakter ${safeChar}`}
            className="relative z-10 w-full h-full touch-none"
          />

          {/* Loading State */}
          {isLoading && (
            <div className="absolute inset-0 z-20 bg-cream-50/85 flex flex-col items-center justify-center gap-2 text-xs font-bold text-ink-600">
              <Loader2 className="w-6 h-6 text-bamboo-600 animate-spin" />
              <span>Memuat goresan {safeChar}...</span>
            </div>
          )}

          {/* Error State */}
          {loadError && !isLoading && (
            <div
              role="alert"
              className="absolute inset-0 z-20 bg-cream-50/95 p-4 flex flex-col items-center justify-center text-center gap-2"
            >
              <p className="text-xs font-bold text-coral-700">{loadError}</p>
            </div>
          )}

          {/* Completed Corner Stamp */}
          {isCompleted && mode === 'practice' && (
            <div
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-bamboo-500 text-white flex items-center justify-center shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
          )}
        </div>

        {/* Live Progress Strip (Practice Mode) */}
        {mode === 'practice' && totalStrokes > 0 && (
          <div className="w-full max-w-[260px] mt-2.5 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-ink-600 tabular-nums">
              <span>
                Goresan {Math.min(completedStrokes, totalStrokes)} / {totalStrokes}
              </span>
              <span className={totalMistakes > 0 ? 'text-coral-600' : 'text-bamboo-700'}>
                Koreksi: {totalMistakes}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-cream-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-bamboo-500 transition-[width] duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Live Contextual Status Message */}
      <p
        aria-live="polite"
        className={`text-xs font-semibold text-center leading-relaxed px-2 ${
          statusTone === 'success'
            ? 'text-bamboo-700'
            : statusTone === 'error'
              ? 'text-coral-700'
              : 'text-ink-600'
        }`}
      >
        {statusMessage}
      </p>

      {/* Canvas Action Controls */}
      <div className={`flex items-center justify-center gap-2 ${compact ? 'pt-0' : 'pt-0.5'}`}>
        <button
          type="button"
          onClick={handleReplay}
          disabled={isLoading || Boolean(loadError)}
          aria-label={mode === 'demo' ? 'Putar ulang animasi goresan' : 'Ulangi latihan menulis'}
          className="min-h-[40px] px-3 rounded-xl bg-white border-2 border-cream-300 border-b-4 active:border-b-2 active:translate-y-[1px] inline-flex items-center gap-1.5 text-xs font-bold text-ink-800 hover:bg-cream-100 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 text-bamboo-600" />
          <span>{mode === 'demo' ? (isAnimatingDemo ? 'Memutar...' : 'Putar Ulang') : 'Ulangi'}</span>
        </button>

        {mode === 'practice' && (
          <>
            <button
              type="button"
              onClick={() => setShowOutline((v) => !v)}
              disabled={isLoading || Boolean(loadError)}
              aria-pressed={showOutline}
              aria-label={showOutline ? 'Sembunyikan garis bantu' : 'Tampilkan garis bantu'}
              className="min-h-[40px] px-3 rounded-xl bg-white border-2 border-cream-300 border-b-4 active:border-b-2 active:translate-y-[1px] inline-flex items-center gap-1.5 text-xs font-bold text-ink-800 hover:bg-cream-100 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {showOutline ? (
                <Eye className="w-3.5 h-3.5 text-bamboo-600" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-ink-500" />
              )}
              <span>{showOutline ? 'Panduan' : 'Buta'}</span>
            </button>

            <button
              type="button"
              onClick={handlePeekNextStroke}
              disabled={isLoading || Boolean(loadError) || isCompleted}
              aria-label="Lihat petunjuk goresan berikutnya"
              className="min-h-[40px] px-3 rounded-xl bg-honey-50 border-2 border-honey-300 border-b-4 active:border-b-2 active:translate-y-[1px] inline-flex items-center gap-1.5 text-xs font-bold text-honey-800 hover:bg-honey-100 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5 text-honey-600" />
              <span>Petunjuk</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
