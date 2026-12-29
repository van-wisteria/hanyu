import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { TeacherTalkData } from '../../types/app';
import {
  fetchTtsAudioUrl,
  playMandarinAudio,
  stopAllAudio,
} from '../../utils/audioPlayer';
import { formatAudioTime } from '../../utils/lessonHelpers';
import { getVoiceForSpeaker } from '../../utils/ttsConfig';
import { PandaMascot, PandaMiniAvatar } from '../mascot/PandaMascot';
import { MandarinText } from '../ui/MandarinText';
import { TactileButton } from '../ui/TactileButton';

interface TeacherTalkViewProps {
  data: TeacherTalkData;
  onCompleteStage: () => void;
}

const SPEED_OPTIONS = [1.0, 1.25, 1.5] as const;

export const TeacherTalkView: React.FC<TeacherTalkViewProps> = ({
  data,
  onCompleteStage,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number>(
    Math.max(30, data.durationSeconds || 120)
  );
  const [speedIndex, setSpeedIndex] = useState(0);
  const [showScript, setShowScript] = useState(false);

  const duration = Math.max(1, audioDuration);
  const playbackRate = SPEED_OPTIONS[speedIndex];
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mountedRef = useRef(true);

  // Stop audio cleanly on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      stopAllAudio();
    };
  }, []);

  // Reset podcast player if unit changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsPlaying(false);
    setIsLoadingAudio(false);
    setAudioError(null);
    setCurrentTime(0);
    setAudioDuration(Math.max(30, data.durationSeconds || 120));
  }, [data.podcastScript, data.durationSeconds]);

  const ensurePodcastAudio = async (): Promise<HTMLAudioElement | null> => {
    if (audioRef.current) {
      return audioRef.current;
    }

    setIsLoadingAudio(true);
    setAudioError(null);
    try {
      const blobUrl = await fetchTtsAudioUrl({
        text: data.podcastScript,
        lang: 'id-ID',
        voice: 'Puck',
        stylePreset: 'indonesian_podcast',
      });

      if (!mountedRef.current) return null;

      const audio = new Audio(blobUrl);
      audio.playbackRate = playbackRate;
      audio.onloadedmetadata = () => {
        if (mountedRef.current && Number.isFinite(audio.duration) && audio.duration > 0) {
          setAudioDuration(audio.duration);
        }
      };
      audio.ontimeupdate = () => {
        if (mountedRef.current) {
          setCurrentTime(audio.currentTime);
        }
      };
      audio.onended = () => {
        if (mountedRef.current) {
          setIsPlaying(false);
          setCurrentTime(
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : duration
          );
        }
      };
      audio.onerror = () => {
        if (mountedRef.current) {
          setIsPlaying(false);
          setAudioError('Gagal memutar file audio podcast. Coba ketuk Putar lagi.');
        }
      };

      audioRef.current = audio;
      return audio;
    } catch (err) {
      if (mountedRef.current) {
        setAudioError(
          err instanceof Error
            ? err.message
            : 'Gagal menyiapkan suara AI Bao Laoshi.'
        );
      }
      return null;
    } finally {
      if (mountedRef.current) {
        setIsLoadingAudio(false);
      }
    }
  };

  const handleTogglePlay = async () => {
    if (isLoadingAudio) return;

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    // Stop any word-example audio before playing the podcast
    stopAllAudio();

    const audio = await ensurePodcastAudio();
    if (!audio || !mountedRef.current) return;

    if (audio.duration && currentTime >= audio.duration - 0.5) {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
    audio.playbackRate = playbackRate;

    try {
      await audio.play();
      if (mountedRef.current) {
        setIsPlaying(true);
      }
    } catch {
      if (mountedRef.current) {
        setIsPlaying(false);
        setAudioError('Browser menahan pemutaran otomatis. Ketuk Putar sekali lagi ya.');
      }
    }
  };

  const handleSeek = (nextSec: number) => {
    const maxDur =
      audioRef.current && Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
        ? audioRef.current.duration
        : duration;
    const clamped = Math.max(0, Math.min(maxDur, nextSec));
    setCurrentTime(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped;
    }
  };

  const handleCycleSpeed = () => {
    const nextIdx = (speedIndex + 1) % SPEED_OPTIONS.length;
    setSpeedIndex(nextIdx);
    const nextRate = SPEED_OPTIONS[nextIdx];
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const progressPercent = Math.min(100, Math.round((currentTime / duration) * 100));

  return (
    <div className="flex-1 flex flex-col gap-4 pb-8">
      {/* Bao Laoshi Teacher Mode Banner + Editorial Comic Infographic Poster */}
      <article className="rounded-3xl bg-cream-100 border-2 border-cream-300 p-4 sm:p-5 space-y-5">
        {/* Top Teacher Header */}
        <div className="flex flex-col items-center text-center border-b-2 border-dashed border-cream-300 pb-4">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-bamboo-700 mb-1">
            <Headphones className="w-4 h-4 text-bamboo-600" />
            <span>{data.episodeLabel} · Poster Catatan Guru</span>
          </div>

          <PandaMascot
            mood="teacher"
            size="md"
            interactive={true}
            showSpeechBubble={false}
          />

          <h2 className="text-lg font-extrabold text-ink-900 mt-1 leading-snug max-w-[320px]">
            {data.title}
          </h2>
        </div>

        {/* Structured Visual Poster Blocks */}
        <div className="space-y-4">
          {data.visualPosterBlocks.map((block, index) => {
            if (block.type === 'hook_header') {
              return (
                <section
                  key={`hook-${index}`}
                  className="rounded-2xl bg-honey-50 border-2 border-honey-200 p-4 space-y-1.5"
                >
                  {block.kicker && (
                    <p className="text-[11px] font-extrabold text-honey-700">
                      {block.kicker}
                    </p>
                  )}
                  <h3 className="text-base font-extrabold text-ink-900 leading-snug">
                    {block.headline}
                  </h3>
                  <p className="text-xs text-ink-700 leading-relaxed">
                    {block.subheadline}
                  </p>
                </section>
              );
            }

            if (block.type === 'formula_box') {
              return (
                <section
                  key={`formula-${index}`}
                  className="rounded-2xl bg-bamboo-50/80 border-2 border-dashed border-bamboo-500 p-4 space-y-3"
                >
                  <p className="text-[11px] font-extrabold text-bamboo-700">
                    {block.label || 'Rumus Inti'}
                  </p>
                  <div className="rounded-xl bg-white border border-bamboo-200 px-3.5 py-2.5 text-center">
                    <p className="font-display text-sm sm:text-base font-extrabold text-ink-900">
                      {block.formula}
                    </p>
                  </div>
                  <p className="text-xs text-ink-700 leading-relaxed">
                    {block.explanation}
                  </p>

                  {block.examples && block.examples.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {block.examples.map((ex, exIdx) => (
                        <div
                          key={exIdx}
                          className="rounded-xl bg-white/90 border border-cream-300 px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-hanzi text-sm font-bold text-ink-900">
                              {ex.hanzi}
                            </p>
                            <p className="text-[11px] font-semibold text-bamboo-600">
                              {ex.pinyin} · <span className="text-ink-500 font-medium">{ex.meaningId}</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void playMandarinAudio(ex.hanzi.split(' ')[0])}
                            aria-label={`Putar contoh ${ex.hanzi}`}
                            className="w-9 h-9 rounded-xl bg-cream-50 border border-cream-300 flex items-center justify-center text-bamboo-600 shrink-0 cursor-pointer hover:bg-bamboo-50"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            }

            if (block.type === 'comic_dialogue') {
              return (
                <section
                  key={`comic-${index}`}
                  className="rounded-2xl bg-white border-2 border-cream-300 p-4 space-y-3"
                >
                  <div className="flex items-baseline justify-between border-b border-cream-200 pb-2">
                    <p className="text-xs font-extrabold text-ink-900">
                      Komik Mini
                    </p>
                    <span className="text-[11px] font-medium text-ink-500">
                      {block.scenario}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {block.lines.map((line, lineIdx) => {
                      const isB = line.speaker === 'B';
                      return (
                        <div
                          key={lineIdx}
                          className={`flex items-end gap-2.5 ${isB ? 'flex-row-reverse' : 'flex-row'}`}
                        >
                          {/* Mini Comic Character Avatar */}
                          <div
                            className={`w-10 h-10 rounded-2xl border-2 flex items-center justify-center shrink-0 ${
                              isB
                                ? 'bg-bamboo-50 border-bamboo-300'
                                : 'bg-honey-100 border-honey-400'
                            }`}
                          >
                            {isB ? (
                              <PandaMiniAvatar size={32} />
                            ) : (
                              <span className="font-display text-sm font-extrabold text-honey-700">
                                {line.speakerName.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                          </div>

                          {/* Speech Bubble */}
                          <div
                            className={`flex-1 rounded-2xl border-2 px-3.5 py-2.5 ${
                              isB
                                ? 'bg-bamboo-50/70 border-bamboo-200 rounded-br-md'
                                : 'bg-cream-50 border-cream-300 rounded-bl-md'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[11px] font-bold text-ink-500">
                                {line.speakerName}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const { voice, stylePreset } = getVoiceForSpeaker(
                                    line.speakerName,
                                    line.speaker
                                  );
                                  void playMandarinAudio(line.hanzi, undefined, {
                                    lang: 'zh-CN',
                                    voice,
                                    stylePreset,
                                  });
                                }}
                                aria-label={`Putar dialog ${line.speakerName}: ${line.hanzi}`}
                                className="w-7 h-7 rounded-lg bg-white border border-cream-300 flex items-center justify-center text-bamboo-600 cursor-pointer hover:bg-bamboo-50"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <MandarinText
                              hanzi={line.hanzi}
                              pinyin={line.pinyin}
                              meaningId={line.meaningId}
                              size="sm"
                            />
                            <p className="text-xs text-ink-600 mt-1">
                              {line.meaningId}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            }

            if (block.type === 'common_pitfall') {
              return (
                <section
                  key={`pitfall-${index}`}
                  className="rounded-2xl bg-coral-50 border-2 border-coral-400 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-coral-600 shrink-0" />
                    <h3 className="text-sm font-extrabold text-coral-700">
                      {block.warningTitle}
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <div className="rounded-xl bg-white border border-coral-200 px-3 py-2 flex items-start gap-2">
                      <XCircle className="w-4 h-4 text-coral-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-coral-600">Hindari</p>
                        <p className="font-hanzi text-sm font-bold text-ink-900 line-through decoration-coral-500">
                          {block.wrongExample}
                        </p>
                        <p className="text-[11px] text-ink-500">{block.wrongPinyin}</p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-bamboo-300 px-3 py-2 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-bamboo-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-bamboo-700">Yang Benar</p>
                        <p className="font-hanzi text-sm font-bold text-ink-900">
                          {block.rightExample}
                        </p>
                        <p className="text-[11px] text-ink-500">{block.rightPinyin}</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs font-medium text-ink-700 leading-relaxed">
                    {block.correction}
                  </p>
                </section>
              );
            }

            return null;
          })}
        </div>

        {/* Collapsible Podcast Transcript */}
        <div className="border-t border-cream-300 pt-3">
          <button
            type="button"
            onClick={() => setShowScript((v) => !v)}
            aria-expanded={showScript}
            className="w-full min-h-[40px] flex items-center justify-between text-xs font-bold text-ink-700 hover:text-bamboo-700 cursor-pointer"
          >
            <span>Baca Transkrip Mini-Podcast Bao Laoshi</span>
            {showScript ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showScript && (
            <p className="mt-2 rounded-2xl bg-white border border-cream-300 p-3.5 text-xs text-ink-700 leading-relaxed">
              {data.podcastScript}
            </p>
          )}
        </div>
      </article>

      {/* Podcast-Style Bottom Audio Player */}
      <section
        aria-label="Pemutar Podcast Teacher Talk"
        className="sticky bottom-0 z-20 rounded-3xl bg-white border-2 border-cream-300 shadow-[0_-6px_24px_rgba(31,43,36,0.08)] p-4 space-y-3"
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-ink-500 tabular-nums">
            <span>{formatAudioTime(currentTime)}</span>
            <span className="text-bamboo-700 truncate px-2">
              {isLoadingAudio
                ? 'Menyiapkan suara natural Bao Laoshi...'
                : isPlaying
                  ? 'Bao Laoshi sedang menjelaskan...'
                  : 'Mini-Podcast Teacher Talk'}
            </span>
            <span>{formatAudioTime(duration)}</span>
          </div>

          {audioError && (
            <p role="alert" className="text-[11px] font-semibold text-coral-600 text-center">
              {audioError}
            </p>
          )}

          <div className="relative flex items-center">
            <input
              type="range"
              min={0}
              max={duration}
              step={1}
              value={Math.floor(currentTime)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Posisi audio podcast"
              className="w-full h-2 rounded-full accent-bamboo-500 cursor-pointer"
            />
          </div>
          <div className="sr-only">{progressPercent}% selesai</div>
        </div>

        {/* Podcast Transport Controls */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label={`Kecepatan audio ${playbackRate.toFixed(playbackRate === 1.25 ? 2 : 1)}x`}
            className="min-h-[44px] min-w-[56px] px-2.5 rounded-2xl bg-cream-100 border-2 border-cream-300 text-xs font-extrabold text-ink-900 tabular-nums cursor-pointer hover:bg-cream-200 whitespace-nowrap"
          >
            {playbackRate === 1.25 ? '1.25x' : `${playbackRate.toFixed(1)}x`}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSeek(currentTime - 15)}
              aria-label="Mundur 15 detik"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-2xl bg-cream-100 border-2 border-cream-300 flex items-center justify-center gap-1 text-xs font-bold text-ink-700 cursor-pointer hover:bg-cream-200"
            >
              <RotateCcw className="w-4 h-4" />
              <span>15s</span>
            </button>

            <TactileButton
              variant="bamboo"
              size="md"
              disabled={isLoadingAudio}
              onClick={() => void handleTogglePlay()}
              aria-label={
                isLoadingAudio
                  ? 'Menyiapkan audio podcast Teacher Talk'
                  : isPlaying
                    ? 'Jeda podcast Teacher Talk'
                    : 'Putar podcast Teacher Talk'
              }
              className="min-w-[56px]"
            >
              {isLoadingAudio ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-5 h-5 fill-white" />
              ) : (
                <Play className="w-5 h-5 fill-white ml-0.5" />
              )}
            </TactileButton>

            <button
              type="button"
              onClick={() => handleSeek(currentTime + 15)}
              aria-label="Maju 15 detik"
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-2xl bg-cream-100 border-2 border-cream-300 flex items-center justify-center gap-1 text-xs font-bold text-ink-700 cursor-pointer hover:bg-cream-200"
            >
              <span>15s</span>
              <RotateCw className="w-4 h-4" />
            </button>
          </div>

          <TactileButton
            variant="honey"
            size="sm"
            onClick={() => {
              stopAllAudio();
              setIsPlaying(false);
              onCompleteStage();
            }}
          >
            <span>Kuis</span>
            <ArrowRight className="w-4 h-4" />
          </TactileButton>
        </div>
      </section>
    </div>
  );
};
