import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Film,
  Flag,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Target,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { useLearningContext } from '../../context/LearningContext';
import {
  DialogueSubtitleLine,
  PandaMood,
  TranscriptWordToken,
  VideoCheckpoint,
  VideoImmersionData,
} from '../../types/app';
import { VideoImmersionDataV2 } from '../../types/curriculum';
import {
  playMandarinAudio,
  stopAllAudio,
} from '../../utils/audioPlayer';
import {
  areAllCheckpointsCleared,
  checkCheckpointAnswer,
  getActiveDialogueIndex,
  getActiveDialogueLine,
  getEffectiveImmersionDuration,
  getTriggeredCheckpoint,
} from '../../utils/immersionHelpers';
import { formatAudioTime } from '../../utils/lessonHelpers';
import { getVoiceForSpeaker } from '../../utils/ttsConfig';
import { PandaMascot } from '../mascot/PandaMascot';
import { TactileButton } from '../ui/TactileButton';

interface VideoImmersionPlayerProps {
  data: VideoImmersionData | VideoImmersionDataV2;
  unitCode: string;
  onCompleteStage: () => void;
}

export const VideoImmersionPlayer: React.FC<VideoImmersionPlayerProps> = ({
  data,
  unitCode,
  onCompleteStage,
}) => {
  const { openLaoshiChat } = useLearningContext();
  const roleplayScenario = 'roleplayScenario' in data ? data.roleplayScenario : undefined;
  const duration = useMemo(
    () => getEffectiveImmersionDuration(data.durationSeconds, data.dialogue),
    [data.durationSeconds, data.dialogue]
  );

  const hasVideoSource = Boolean(data.videoUrl && data.videoUrl.trim().length > 0);
  const [videoFailed, setVideoFailed] = useState(!hasVideoSource);
  const useVisualNovel = !hasVideoSource || videoFailed;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSpokenLineIdRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [hasFinishedPlayback, setHasFinishedPlayback] = useState(false);

  // Independent subtitle toggles
  const [showHanzi, setShowHanzi] = useState(true);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);

  // Interactive checkpoints state
  const [clearedCheckpointIds, setClearedCheckpointIds] = useState<string[]>([]);
  const [activeCheckpoint, setActiveCheckpoint] = useState<VideoCheckpoint | null>(null);
  const [selectedCheckpointOption, setSelectedCheckpointOption] = useState<number | null>(null);
  const [checkpointFeedback, setCheckpointFeedback] = useState<{
    isCorrect: boolean;
    text: string;
  } | null>(null);

  // Clickable transcript word popover
  const [selectedToken, setSelectedToken] = useState<{
    token: TranscriptWordToken;
    lineId: string;
  } | null>(null);

  const activeLine = useMemo(
    () => getActiveDialogueLine(data.dialogue, currentTime),
    [data.dialogue, currentTime]
  );

  const activeLineIndex = useMemo(
    () => getActiveDialogueIndex(data.dialogue, currentTime),
    [data.dialogue, currentTime]
  );

  const allCheckpointsCleared = useMemo(
    () => areAllCheckpointsCleared(data.checkpoints, clearedCheckpointIds),
    [data.checkpoints, clearedCheckpointIds]
  );

  const speakLine = useCallback((line: DialogueSubtitleLine) => {
    const { voice, stylePreset } = getVoiceForSpeaker(line.speakerName, line.speaker);
    void playMandarinAudio(line.hanzi, line.audioUrl, {
      lang: 'zh-CN',
      rate: 0.96,
      voice,
      stylePreset,
    });
  }, []);

  // Only fetch TTS audio when dialogue actually plays to conserve AI Studio voice quota

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopAllAudio();
    };
  }, []);

  // Trigger checkpoint pause if playback hits or crosses pauseAtSeconds
  const evaluateCheckpointsAt = useCallback(
    (timeSeconds: number): boolean => {
      const triggered = getTriggeredCheckpoint(
        data.checkpoints,
        timeSeconds,
        clearedCheckpointIds
      );
      if (triggered) {
        setIsPlaying(false);
        stopAllAudio();
        if (videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause();
        }
        setCurrentTime(triggered.pauseAtSeconds);
        setActiveCheckpoint(triggered);
        setSelectedCheckpointOption(null);
        setCheckpointFeedback(null);
        return true;
      }
      return false;
    },
    [data.checkpoints, clearedCheckpointIds]
  );

  // Visual Novel automatic playback timer
  useEffect(() => {
    if (!useVisualNovel || !isPlaying || activeCheckpoint) return;

    const tickMs = 250;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = Math.min(duration, Number((prev + tickMs / 1000).toFixed(2)));
        const hitCheckpoint = getTriggeredCheckpoint(
          data.checkpoints,
          next,
          clearedCheckpointIds
        );
        if (hitCheckpoint) {
          setIsPlaying(false);
          stopAllAudio();
          setActiveCheckpoint(hitCheckpoint);
          setSelectedCheckpointOption(null);
          setCheckpointFeedback(null);
          return hitCheckpoint.pauseAtSeconds;
        }
        if (next >= duration) {
          setIsPlaying(false);
          setHasFinishedPlayback(true);
          return duration;
        }
        return next;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [useVisualNovel, isPlaying, activeCheckpoint, duration, data.checkpoints, clearedCheckpointIds]);

  // Speak each Visual Novel dialogue line automatically as playback enters it
  useEffect(() => {
    if (!useVisualNovel || !isPlaying || activeCheckpoint || !activeLine) return;
    if (lastSpokenLineIdRef.current !== activeLine.id) {
      lastSpokenLineIdRef.current = activeLine.id;
      speakLine(activeLine);
    }
  }, [useVisualNovel, isPlaying, activeCheckpoint, activeLine, speakLine]);

  const handleTogglePlay = () => {
    if (activeCheckpoint) return;

    if (isPlaying) {
      setIsPlaying(false);
      stopAllAudio();
      videoRef.current?.pause();
      return;
    }

    // Restart from beginning if already at the end
    let startTime = currentTime;
    if (startTime >= duration - 0.1) {
      startTime = 0;
      setCurrentTime(0);
      lastSpokenLineIdRef.current = null;
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
      }
    }

    if (evaluateCheckpointsAt(startTime)) return;

    setIsPlaying(true);
    if (!useVisualNovel && videoRef.current) {
      void videoRef.current.play().catch(() => {
        setVideoFailed(true);
      });
    } else if (activeLine) {
      lastSpokenLineIdRef.current = activeLine.id;
      speakLine(activeLine);
    }
  };

  const handleJumpToLine = (line: DialogueSubtitleLine, autoSpeak = true) => {
    if (activeCheckpoint) return;
    setCurrentTime(line.start);
    if (videoRef.current) {
      videoRef.current.currentTime = line.start;
    }
    if (evaluateCheckpointsAt(line.start)) return;

    lastSpokenLineIdRef.current = line.id;
    if (autoSpeak) {
      speakLine(line);
    }
  };

  const handleStepLine = (delta: -1 | 1) => {
    if (activeCheckpoint || !data.dialogue.length) return;
    const nextIdx = Math.max(
      0,
      Math.min(data.dialogue.length - 1, activeLineIndex + delta)
    );
    const targetLine = data.dialogue[nextIdx];
    if (!targetLine) return;

    // Check if stepping forward crosses an uncleared checkpoint
    if (delta > 0 && evaluateCheckpointsAt(targetLine.start)) {
      return;
    }

    handleJumpToLine(targetLine, true);
  };

  const handleJumpToNextCheckpoint = () => {
    const nextCp = [...data.checkpoints]
      .sort((a, b) => a.pauseAtSeconds - b.pauseAtSeconds)
      .find((cp) => !clearedCheckpointIds.includes(cp.id));
    if (!nextCp) return;
    setIsPlaying(false);
    stopAllAudio();
    setCurrentTime(nextCp.pauseAtSeconds);
    setActiveCheckpoint(nextCp);
    setSelectedCheckpointOption(null);
    setCheckpointFeedback(null);
  };

  const handleSubmitCheckpoint = () => {
    if (!activeCheckpoint || selectedCheckpointOption === null) return;
    const isCorrect = checkCheckpointAnswer(
      activeCheckpoint,
      selectedCheckpointOption
    );

    if (isCorrect) {
      setCheckpointFeedback({
        isCorrect: true,
        text: activeCheckpoint.explanation,
      });
      setClearedCheckpointIds((prev) =>
        prev.includes(activeCheckpoint.id) ? prev : [...prev, activeCheckpoint.id]
      );
    } else {
      setCheckpointFeedback({
        isCorrect: false,
        text: 'Belum tepat! Coba baca ulang transkrip dialog terakhir di bawah lalu pilih jawaban lain.',
      });
    }
  };

  const handleResumeAfterCheckpoint = () => {
    if (!activeCheckpoint) return;
    const resumeTime = Math.min(duration, activeCheckpoint.pauseAtSeconds + 0.15);
    setActiveCheckpoint(null);
    setSelectedCheckpointOption(null);
    setCheckpointFeedback(null);
    setCurrentTime(resumeTime);
    if (videoRef.current) {
      videoRef.current.currentTime = resumeTime;
      void videoRef.current.play().catch(() => {});
    }
    setIsPlaying(true);
  };

  const progressRatio = Math.min(100, Math.round((currentTime / duration) * 100));
  const isBaoSpeaking = activeLine?.speaker === 'B';
  const baoStageMood: PandaMood = activeCheckpoint
    ? checkpointFeedback
      ? checkpointFeedback.isCorrect
        ? 'happy'
        : 'sad'
      : 'thinking'
    : activeLine?.speaker === 'B'
      ? activeLine.mood ?? 'teacher'
      : 'idle';

  return (
    <div className="flex-1 flex flex-col justify-between gap-4 pb-24">
      <div className="space-y-4">
        {/* Stage Header */}
        <div className="flex items-baseline justify-between px-1">
          <div>
            <p className="text-xs font-bold text-bamboo-600 flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" />
              <span>Sesi 5 · Immersion &amp; Roleplay</span>
            </p>
            <h1 className="text-lg font-extrabold text-ink-900 mt-0.5 leading-snug">
              {data.title}
            </h1>
          </div>
          <span className="text-xs font-bold text-honey-700 tabular-nums shrink-0">
            Checkpoint {clearedCheckpointIds.length}/{data.checkpoints.length}
          </span>
        </div>

        {/* Responsive 2-column desktop stage: Left = Video/Stage + Subtitles, Right = Transcript + Roleplay */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-4 items-start">
        <div className="space-y-4">
        {/* Main Video OR Interactive Visual Novel Stage */}
        <section
          aria-label="Panggung percakapan Video Immersion"
          className="relative rounded-3xl bg-cream-100 border-2 border-cream-300 overflow-hidden shadow-xs"
        >
          {/* Top Scene Meta Strip */}
          <div className="px-4 py-2.5 bg-white/80 border-b border-cream-300 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-ink-700 truncate">
              {data.settingLabel} · {unitCode}
            </span>
            <span className="text-[11px] font-semibold text-bamboo-700 shrink-0">
              {useVisualNovel ? 'Panggung Visual Novel' : 'Video Interaktif'}
            </span>
          </div>

          {/* Stage Visual Viewport */}
          {!useVisualNovel && data.videoUrl ? (
            <div className="relative aspect-video bg-ink-900">
              <video
                ref={videoRef}
                src={data.videoUrl}
                playsInline
                onError={() => setVideoFailed(true)}
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime;
                  setCurrentTime(t);
                  evaluateCheckpointsAt(t);
                }}
                onEnded={() => {
                  setIsPlaying(false);
                  setHasFinishedPlayback(true);
                }}
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="relative px-4 pt-4 pb-3 bg-gradient-to-b from-honey-50 via-cream-50 to-bamboo-50/70">
              {/* Subtle Illustrated Bamboo Backdrop */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 150"
                className="absolute inset-0 w-full h-full text-bamboo-500/10 pointer-events-none select-none"
                preserveAspectRatio="none"
                fill="currentColor"
              >
                <rect x="20" y="0" width="8" height="150" rx="4" />
                <path d="M 28 38 C 62 24, 88 28, 102 42 C 74 52, 48 52, 28 38 Z" />
                <rect x="330" y="0" width="9" height="150" rx="4.5" />
                <path d="M 330 56 C 296 42, 270 48, 254 62 C 282 70, 308 70, 330 56 Z" />
                <circle cx="180" cy="36" r="24" className="text-honey-400/20" />
              </svg>

              {/* Two-Character Interactive Stage */}
              <div className="relative z-10 grid grid-cols-2 items-end gap-3 pt-1">
                {/* Speaker A: Partner Character */}
                <div
                  className={`flex flex-col items-center transition-all duration-200 ${
                    !isBaoSpeaking
                      ? 'scale-100 opacity-100'
                      : 'scale-95 opacity-65'
                  }`}
                >
                  <div
                    className={`relative w-20 h-20 rounded-3xl border-2 flex items-center justify-center transition-all ${
                      !isBaoSpeaking
                        ? 'bg-white border-honey-400 shadow-sm'
                        : 'bg-white/75 border-cream-300'
                    }`}
                  >
                    <PartnerAvatarSvg
                      name={data.partnerName}
                      isSpeaking={!isBaoSpeaking && isPlaying}
                    />
                    {!isBaoSpeaking && isPlaying && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-honey-400 border-2 border-ink-900 flex items-center justify-center"
                      >
                        <Volume2 className="w-3 h-3 text-ink-900" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-extrabold text-ink-900 mt-1.5">
                    {data.partnerName}
                  </p>
                  <p className="text-[10px] font-semibold text-ink-500">
                    {data.partnerRole}
                  </p>
                </div>

                {/* Speaker B: Bao Laoshi */}
                <div
                  className={`flex flex-col items-center transition-all duration-200 ${
                    isBaoSpeaking
                      ? 'scale-100 opacity-100'
                      : 'scale-95 opacity-70'
                  }`}
                >
                  <div
                    className={`relative w-24 h-24 rounded-3xl border-2 flex items-center justify-center overflow-hidden transition-all ${
                      isBaoSpeaking
                        ? 'bg-white border-bamboo-500 shadow-sm'
                        : 'bg-white/75 border-cream-300'
                    }`}
                  >
                    <PandaMascot
                      mood={baoStageMood}
                      size="sm"
                      interactive={false}
                      showSpeechBubble={false}
                      className="scale-[0.78] -my-3"
                    />
                    {isBaoSpeaking && isPlaying && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-bamboo-500 border-2 border-white flex items-center justify-center"
                      >
                        <Volume2 className="w-3 h-3 text-white" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-extrabold text-ink-900 mt-1.5">
                    Bao Laoshi
                  </p>
                  <p className="text-[10px] font-semibold text-bamboo-700">
                    Guru Panda
                  </p>
                </div>
              </div>

              {/* Active Subtitle Dialogue Card */}
              <div
                aria-live="polite"
                className="relative z-10 mt-3 rounded-2xl bg-white/95 border-2 border-cream-300 p-3.5 min-h-[104px] flex flex-col justify-center"
              >
                {activeLine ? (
                  <div className="space-y-1 text-center">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span
                        className={
                          isBaoSpeaking ? 'text-bamboo-600' : 'text-honey-700'
                        }
                      >
                        {activeLine.speakerName} berkata:
                      </span>
                      <button
                        type="button"
                        onClick={() => speakLine(activeLine)}
                        aria-label={`Putar ulang kalimat ${activeLine.hanzi}`}
                        className="inline-flex items-center gap-1 text-bamboo-600 hover:text-bamboo-700 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Dengar</span>
                      </button>
                    </div>

                    {showHanzi && (
                      <p className="font-hanzi text-xl font-bold text-ink-900 leading-snug pt-0.5">
                        {activeLine.hanzi}
                      </p>
                    )}

                    {showPinyin && (
                      <p className="text-xs font-bold text-bamboo-600">
                        {activeLine.pinyin}
                      </p>
                    )}

                    {showTranslation && (
                      <p className="text-xs font-medium text-ink-600">
                        “{activeLine.meaningId}”
                      </p>
                    )}

                    {!showHanzi && !showPinyin && !showTranslation && (
                      <p className="text-xs font-semibold text-ink-400 py-2">
                        Mode dengar murni aktif — nyalakan salah satu takarir di bawah bila perlu.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-ink-500 text-center">
                    Tekan Putar untuk memulai percakapan imersif.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Timeline & Playback Controls */}
          <div className="px-4 py-3 bg-white border-t border-cream-300 space-y-2.5">
            {/* Timeline Progress Bar with Checkpoint Markers */}
            <div className="space-y-1">
              <div className="relative h-2.5 rounded-full bg-cream-200 overflow-visible">
                <div
                  className="h-full rounded-full bg-bamboo-500 transition-[width] duration-200"
                  style={{ width: `${progressRatio}%` }}
                />
                {data.checkpoints.map((cp, idx) => {
                  const pct = Math.min(96, Math.max(4, (cp.pauseAtSeconds / duration) * 100));
                  const isCleared = clearedCheckpointIds.includes(cp.id);
                  return (
                    <span
                      key={cp.id}
                      title={`Checkpoint ${idx + 1} (${formatAudioTime(cp.pauseAtSeconds)})`}
                      style={{ left: `${pct}%` }}
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 ${
                        isCleared
                          ? 'bg-bamboo-500 border-white'
                          : 'bg-honey-400 border-ink-900'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-ink-500 tabular-nums">
                <span>{formatAudioTime(currentTime)}</span>
                <span>
                  Baris {Math.max(1, activeLineIndex + 1)} / {data.dialogue.length}
                </span>
                <span>{formatAudioTime(duration)}</span>
              </div>
            </div>

            {/* Playback Buttons */}
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleStepLine(-1)}
                disabled={Boolean(activeCheckpoint) || activeLineIndex <= 0}
                aria-label="Baris dialog sebelumnya"
                className="min-w-[42px] min-h-[42px] rounded-2xl bg-cream-100 border border-cream-300 flex items-center justify-center text-ink-700 hover:bg-cream-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <TactileButton
                variant="bamboo"
                size="md"
                onClick={handleTogglePlay}
                disabled={Boolean(activeCheckpoint)}
                aria-label={isPlaying ? 'Jeda percakapan' : 'Putar percakapan'}
                className="min-w-[144px]"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-white" />
                    <span>Jeda</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>
                      {currentTime >= duration - 0.1
                        ? 'Putar Ulang'
                        : currentTime > 0
                          ? 'Lanjutkan'
                          : 'Putar Dialog'}
                    </span>
                  </>
                )}
              </TactileButton>

              <button
                type="button"
                onClick={() => handleStepLine(1)}
                disabled={
                  Boolean(activeCheckpoint) ||
                  activeLineIndex >= data.dialogue.length - 1
                }
                aria-label="Baris dialog berikutnya"
                className="min-w-[42px] min-h-[42px] rounded-2xl bg-cream-100 border border-cream-300 flex items-center justify-center text-ink-700 hover:bg-cream-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  stopAllAudio();
                  setCurrentTime(0);
                  lastSpokenLineIdRef.current = null;
                  if (videoRef.current) videoRef.current.currentTime = 0;
                }}
                disabled={Boolean(activeCheckpoint)}
                aria-label="Ulangi dari awal"
                className="min-w-[42px] min-h-[42px] rounded-2xl bg-cream-100 border border-cream-300 flex items-center justify-center text-ink-700 hover:bg-cream-200 disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Checkpoint Overlay Card */}
          <AnimatePresence>
            {activeCheckpoint && (
              <motion.div
                key={activeCheckpoint.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.18 }}
                role="region"
                aria-label="Checkpoint Pemahaman Video"
                className="border-t-2 border-honey-300 bg-honey-50 p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="shrink-0 -my-2">
                    <PandaMascot
                      mood={
                        checkpointFeedback
                          ? checkpointFeedback.isCorrect
                            ? 'happy'
                            : 'sad'
                          : 'thinking'
                      }
                      size="sm"
                      interactive={false}
                      showSpeechBubble={false}
                      className="scale-[0.72] -m-3"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-extrabold text-honey-700 flex items-center gap-1">
                      <Flag className="w-3.5 h-3.5" />
                      <span>
                        Checkpoint Pemahaman · Dijeda di {formatAudioTime(activeCheckpoint.pauseAtSeconds)}
                      </span>
                    </p>
                    <h2 className="text-sm font-extrabold text-ink-900 mt-0.5 leading-snug">
                      {activeCheckpoint.question}
                    </h2>
                  </div>
                </div>

                <div className="space-y-2">
                  {activeCheckpoint.options.map((opt, idx) => {
                    const isPicked = selectedCheckpointOption === idx;
                    const isCorrectReveal =
                      checkpointFeedback?.isCorrect &&
                      idx === activeCheckpoint.correctIndex;
                    const isWrongPicked =
                      checkpointFeedback &&
                      !checkpointFeedback.isCorrect &&
                      isPicked;

                    let optionStyle =
                      'bg-white border-cream-300 text-ink-900 hover:bg-cream-50';
                    if (isCorrectReveal) {
                      optionStyle =
                        'bg-bamboo-50 border-bamboo-500 text-bamboo-700';
                    } else if (isWrongPicked) {
                      optionStyle = 'bg-coral-50 border-coral-500 text-coral-700';
                    } else if (isPicked) {
                      optionStyle =
                        'bg-bamboo-50/70 border-bamboo-500 text-ink-900';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={Boolean(checkpointFeedback?.isCorrect)}
                        onClick={() => {
                          setSelectedCheckpointOption(idx);
                          if (checkpointFeedback && !checkpointFeedback.isCorrect) {
                            setCheckpointFeedback(null);
                          }
                        }}
                        aria-pressed={isPicked}
                        className={`w-full min-h-[46px] rounded-2xl border-2 border-b-4 active:border-b-2 active:translate-y-[2px] px-3.5 py-2.5 text-left text-xs font-bold transition-all cursor-pointer disabled:cursor-default ${optionStyle}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {checkpointFeedback && (
                  <div
                    className={`rounded-2xl border p-3 flex items-start gap-2 text-xs leading-relaxed ${
                      checkpointFeedback.isCorrect
                        ? 'bg-bamboo-50 border-bamboo-400 text-bamboo-700'
                        : 'bg-coral-50 border-coral-300 text-coral-700'
                    }`}
                  >
                    {checkpointFeedback.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <p className="font-semibold">{checkpointFeedback.text}</p>
                  </div>
                )}

                {checkpointFeedback?.isCorrect ? (
                  <TactileButton
                    variant="bamboo"
                    size="md"
                    fullWidth
                    onClick={handleResumeAfterCheckpoint}
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Lanjutkan Percakapan</span>
                  </TactileButton>
                ) : (
                  <TactileButton
                    variant="honey"
                    size="md"
                    fullWidth
                    disabled={selectedCheckpointOption === null}
                    onClick={handleSubmitCheckpoint}
                  >
                    Jawab Checkpoint
                  </TactileButton>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Independent Subtitle Toggle Bar */}
        <section
          aria-label="Kontrol takarir dinamis"
          className="rounded-2xl bg-white border-2 border-cream-300 p-3 flex items-center justify-between gap-2"
        >
          <span className="text-xs font-bold text-ink-700 shrink-0">
            Takarir:
          </span>
          <div className="grid grid-cols-3 gap-1.5 flex-1 max-w-[280px]">
            <button
              type="button"
              onClick={() => setShowHanzi((v) => !v)}
              aria-pressed={showHanzi}
              className={`min-h-[38px] rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                showHanzi
                  ? 'bg-bamboo-500 border-bamboo-600 text-white'
                  : 'bg-cream-100 border-cream-300 text-ink-500 hover:text-ink-800'
              }`}
            >
              Hanzi
            </button>
            <button
              type="button"
              onClick={() => setShowPinyin((v) => !v)}
              aria-pressed={showPinyin}
              className={`min-h-[38px] rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                showPinyin
                  ? 'bg-bamboo-500 border-bamboo-600 text-white'
                  : 'bg-cream-100 border-cream-300 text-ink-500 hover:text-ink-800'
              }`}
            >
              Pinyin
            </button>
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              aria-pressed={showTranslation}
              className={`min-h-[38px] rounded-xl text-xs font-bold border-2 transition-colors cursor-pointer ${
                showTranslation
                  ? 'bg-bamboo-500 border-bamboo-600 text-white'
                  : 'bg-cream-100 border-cream-300 text-ink-500 hover:text-ink-800'
              }`}
            >
              Indonesia
            </button>
          </div>
        </section>

        {/* Inline Word Definition Popover (when any Hanzi word is clicked) */}
        <AnimatePresence>
          {selectedToken && (
            <motion.div
              key={`${selectedToken.lineId}-${selectedToken.token.hanzi}`}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="region"
              aria-label={`Definisi kata ${selectedToken.token.hanzi}`}
              className="rounded-2xl bg-bamboo-50 border-2 border-bamboo-400 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="font-hanzi text-xl font-bold text-ink-900">
                    {selectedToken.token.hanzi}
                  </span>
                  <span className="text-xs font-extrabold text-bamboo-700">
                    {selectedToken.token.pinyin}
                  </span>
                </div>
                <p className="text-xs font-semibold text-ink-700 mt-0.5">
                  Arti: {selectedToken.token.meaningId}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    void playMandarinAudio(selectedToken.token.hanzi, undefined, {
                      lang: 'zh-CN',
                      rate: 0.85,
                    })
                  }
                  aria-label={`Dengarkan pelafalan ${selectedToken.token.hanzi}`}
                  className="w-9 h-9 rounded-xl bg-white border border-bamboo-300 flex items-center justify-center text-bamboo-600 hover:bg-bamboo-100 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedToken(null)}
                  aria-label="Tutup definisi kata"
                  className="w-9 h-9 rounded-xl bg-white border border-bamboo-300 flex items-center justify-center text-ink-600 hover:bg-cream-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>

        <div className="space-y-4">
        {/* Clickable Synchronized Transcript */}
        <section
          aria-label="Transkrip dialog tersinkronisasi"
          className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-extrabold text-ink-900">
              Transkrip Interaktif
            </h2>
            <span className="text-[11px] font-medium text-ink-500">
              Ketuk kata Hanzi untuk lihat arti
            </span>
          </div>

          <div className="space-y-2.5">
            {data.dialogue.map((line) => {
              const isCurrent = activeLine?.id === line.id;
              return (
                <div
                  key={line.id}
                  className={`rounded-2xl border-2 p-3 transition-colors ${
                    isCurrent
                      ? 'bg-bamboo-50/75 border-bamboo-400'
                      : 'bg-cream-50/70 border-cream-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <button
                      type="button"
                      onClick={() => handleJumpToLine(line, true)}
                      disabled={Boolean(activeCheckpoint)}
                      className="inline-flex items-center gap-1.5 text-left cursor-pointer disabled:cursor-default"
                    >
                      <span
                        className={`text-xs font-extrabold ${
                          line.speaker === 'B'
                            ? 'text-bamboo-700'
                            : 'text-honey-700'
                        }`}
                      >
                        {line.speakerName}
                      </span>
                      <span className="text-[11px] font-semibold text-ink-400 tabular-nums">
                        {formatAudioTime(line.start)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleJumpToLine(line, true)}
                      disabled={Boolean(activeCheckpoint)}
                      aria-label={`Putar baris ${line.speakerName}: ${line.hanzi}`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-bamboo-600 hover:underline cursor-pointer disabled:opacity-40"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Putar</span>
                    </button>
                  </div>

                  {/* Clickable Word Tokens */}
                  {showHanzi && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {line.tokens.map((token, tIdx) => {
                        const isPickedToken =
                          selectedToken?.lineId === line.id &&
                          selectedToken?.token.hanzi === token.hanzi;
                        return (
                          <button
                            key={`${line.id}-tok-${tIdx}`}
                            type="button"
                            onClick={() => {
                              setSelectedToken({ token, lineId: line.id });
                              void playMandarinAudio(token.hanzi, undefined, {
                                lang: 'zh-CN',
                                rate: 0.85,
                              });
                            }}
                            aria-label={`Lihat arti kata ${token.hanzi}`}
                            className={`px-2 py-1 rounded-xl border text-left transition-colors cursor-pointer ${
                              isPickedToken
                                ? 'bg-bamboo-500 border-bamboo-600 text-white'
                                : 'bg-white border-cream-300 text-ink-900 hover:border-bamboo-400 hover:bg-bamboo-50/60'
                            }`}
                          >
                            <span className="font-hanzi text-base font-bold leading-none block">
                              {token.hanzi}
                            </span>
                            {showPinyin && (
                              <span
                                className={`text-[10px] font-semibold block mt-0.5 leading-none ${
                                  isPickedToken
                                    ? 'text-bamboo-50'
                                    : 'text-bamboo-600'
                                }`}
                              >
                                {token.pinyin}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!showHanzi && showPinyin && (
                    <p className="text-xs font-bold text-bamboo-700">
                      {line.pinyin}
                    </p>
                  )}

                  {showTranslation && (
                    <p className="text-xs text-ink-600 mt-1.5 leading-relaxed">
                      {line.meaningId}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* UnitDataV2 Roleplay Mission & Can-Do Criteria */}
        {roleplayScenario && (
          <section
            aria-label="Misi Roleplay dan Kriteria Can-Do"
            className="rounded-3xl bg-honey-50/80 border-2 border-honey-300 p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold text-honey-700 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  Misi Roleplay Can-Do · {roleplayScenario.targetTurns} Giliran
                </p>
                <h2 className="text-sm font-extrabold text-ink-900 mt-0.5 leading-snug">
                  {roleplayScenario.title}
                </h2>
              </div>
              <span className="text-[10px] font-extrabold text-bamboo-700 bg-white border border-bamboo-200 px-2 py-0.5 rounded-lg shrink-0 capitalize">
                {roleplayScenario.register === 'spoken' ? 'Santai' : roleplayScenario.register === 'formal' ? 'Formal' : 'Netral'}
              </span>
            </div>

            <p className="text-xs text-ink-700 leading-relaxed">
              {roleplayScenario.communicativeGoal}
            </p>

            {/* Starter Prompt with Audio */}
            <div className="rounded-2xl bg-white border border-honey-200 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-ink-500">
                  Pembuka dari {roleplayScenario.laoshiRole}:
                </p>
                <p className="font-hanzi text-base font-bold text-ink-900 mt-0.5">
                  {roleplayScenario.starterPrompt.hanzi}
                </p>
                <p className="text-[11px] font-semibold text-bamboo-700">
                  {roleplayScenario.starterPrompt.pinyin}
                </p>
                <p className="text-[11px] text-ink-600">
                  “{roleplayScenario.starterPrompt.meaningId}”
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void playMandarinAudio(roleplayScenario.starterPrompt.hanzi, undefined, {
                    rate: 0.94,
                  })
                }
                aria-label="Putar kalimat pembuka roleplay"
                className="w-10 h-10 rounded-xl bg-honey-100 border border-honey-300 flex items-center justify-center text-honey-700 shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* Suggested Openers */}
            {roleplayScenario.suggestedOpeners.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-ink-700">Contoh Kalimat Pembuka:</p>
                <div className="flex flex-wrap gap-1.5">
                  {roleplayScenario.suggestedOpeners.map((opener) => (
                    <button
                      key={opener}
                      type="button"
                      onClick={() => void playMandarinAudio(opener, undefined, { rate: 0.9 })}
                      className="rounded-xl bg-white border border-cream-300 hover:border-bamboo-400 px-2.5 py-1.5 font-hanzi text-xs font-bold text-ink-900 cursor-pointer"
                    >
                      {opener}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Can-Do Pass Criteria */}
            <div className="space-y-1 pt-1 border-t border-honey-200">
              <p className="text-[11px] font-extrabold text-ink-800">Kriteria Lulus Can-Do:</p>
              <ul className="space-y-1">
                {roleplayScenario.canDoPassCriteria.map((criterion) => (
                  <li key={criterion} className="flex items-start gap-1.5 text-[11px] text-ink-700 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-bamboo-600 shrink-0 mt-0.5" />
                    <span>{criterion}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={openLaoshiChat}
              className="w-full min-h-[42px] rounded-2xl bg-white border-2 border-bamboo-400 hover:bg-bamboo-50 px-3.5 py-2 flex items-center justify-center gap-2 text-xs font-extrabold text-bamboo-700 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Latihan Roleplay Langsung Bersama Bao Laoshi</span>
            </button>
          </section>
        )}
        </div>
        </div>
      </div>

      {/* Stage 5 Completion Action */}
      <div className="pt-2 space-y-2">
        {!allCheckpointsCleared && !activeCheckpoint && (
          <TactileButton
            variant="honey"
            size="md"
            fullWidth
            onClick={handleJumpToNextCheckpoint}
          >
            <Flag className="w-4 h-4" />
            <span>
              Buka Checkpoint Berikutnya ({clearedCheckpointIds.length}/{data.checkpoints.length})
            </span>
          </TactileButton>
        )}

        <TactileButton
          variant="bamboo"
          size="lg"
          fullWidth
          disabled={!allCheckpointsCleared}
          onClick={() => {
            stopAllAudio();
            onCompleteStage();
          }}
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {allCheckpointsCleared
              ? hasFinishedPlayback
                ? 'Selesaikan Unit & Lihat Hasil'
                : 'Semua Checkpoint Selesai · Lihat Hasil Unit'
              : `Selesaikan ${data.checkpoints.length - clearedCheckpointIds.length} Checkpoint untuk Lanjut`}
          </span>
        </TactileButton>
      </div>
    </div>
  );
};

/* Clean illustrated SVG portrait for conversation partner (Lina / Budi) */
const PartnerAvatarSvg: React.FC<{ name: string; isSpeaking: boolean }> = ({
  name,
  isSpeaking,
}) => {
  const isLina = name.toLowerCase().includes('lina');
  return (
    <svg
      viewBox="0 0 80 80"
      className="w-16 h-16"
      role="img"
      aria-label={`Ilustrasi karakter ${name}`}
    >
      {/* Warm background circle */}
      <circle
        cx="40"
        cy="40"
        r="36"
        fill={isLina ? '#FFF4D8' : '#EBF7EE'}
      />
      {/* Hair back */}
      {isLina ? (
        <path
          d="M 18 44 C 16 20, 64 20, 62 44 L 64 60 C 56 64, 24 64, 16 60 Z"
          fill="#352B28"
        />
      ) : (
        <path
          d="M 20 38 C 20 18, 60 18, 60 38 C 56 30, 24 30, 20 38 Z"
          fill="#2D2A2E"
        />
      )}
      {/* Shoulders / Shirt */}
      <path
        d="M 18 74 C 20 58, 60 58, 62 74 Z"
        fill={isLina ? '#E96A52' : '#3C8C5A'}
      />
      {/* Face */}
      <circle cx="40" cy="41" r="17" fill="#FDE0C2" />
      {/* Bangs */}
      <path
        d="M 23 36 C 25 22, 55 22, 57 36 C 48 31, 32 31, 23 36 Z"
        fill={isLina ? '#352B28' : '#2D2A2E'}
      />
      {/* Eyes */}
      <circle cx="33.5" cy="42" r="2.2" fill="#1F2B24" />
      <circle cx="46.5" cy="42" r="2.2" fill="#1F2B24" />
      {/* Rosy cheeks */}
      <ellipse cx="29" cy="46" rx="2.8" ry="1.6" fill="#F29F8F" opacity="0.7" />
      <ellipse cx="51" cy="46" rx="2.8" ry="1.6" fill="#F29F8F" opacity="0.7" />
      {/* Mouth (animates open slightly when speaking) */}
      {isSpeaking ? (
        <ellipse cx="40" cy="49.5" rx="3.5" ry="2.6" fill="#D45742" />
      ) : (
        <path
          d="M 35.5 48.5 Q 40 52.5 44.5 48.5"
          fill="none"
          stroke="#1F2B24"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};
