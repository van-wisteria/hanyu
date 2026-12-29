import { GeminiTtsVoice, TtsStylePreset } from './ttsConfig';

let currentAudioElement: HTMLAudioElement | null = null;
let playbackToken = 0;

export interface SpeakOptions {
  rate?: number;
  lang?: string;
  voice?: GeminiTtsVoice;
  stylePreset?: TtsStylePreset;
  onLoading?: () => void;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

/**
 * Stop any active static audio element or Web Speech API utterance.
 */
export function stopAllAudio(): void {
  playbackToken += 1;

  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.currentTime = 0;
    } catch {
      // ignore cleanup errors
    }
    currentAudioElement = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore speechSynthesis cancel errors
    }
  }
}

function normalizeBrowserSpeechLang(lang?: string): string {
  const raw = (lang ?? 'zh-CN').trim().toLowerCase();
  if (raw.startsWith('id')) return 'id-ID';
  if (raw === 'cmn-cn' || raw.startsWith('zh')) return 'zh-CN';
  return lang?.trim() || 'zh-CN';
}

function pickBestBrowserVoice(targetLang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const lowerTarget = targetLang.toLowerCase();
  const baseLang = lowerTarget.split('-')[0];

  return (
    voices.find((v) => v.lang.toLowerCase() === lowerTarget) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(baseLang)) ??
    null
  );
}

/**
 * Free browser-native fallback via Web Speech API (zh-CN / id-ID).
 * Zero server cost and zero Gemini API quota usage.
 */
export function playBrowserSpeech(
  text: string,
  options: Pick<SpeakOptions, 'lang' | 'rate' | 'onStart' | 'onEnd' | 'onError'> = {},
  tokenOverride?: number
): Promise<boolean> {
  const cleanText = text.trim();
  const myToken = tokenOverride ?? playbackToken;

  if (
    !cleanText ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    if (myToken === playbackToken) {
      options.onEnd?.();
    }
    return Promise.resolve(false);
  }

  const targetLang = normalizeBrowserSpeechLang(options.lang);
  const clampedRate = Math.max(0.65, Math.min(1.6, options.rate ?? 1.0));

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (myToken === playbackToken) {
        options.onEnd?.();
      }
      resolve(ok);
    };

    try {
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = targetLang;
      utterance.rate = clampedRate;

      const matchedVoice = pickBestBrowserVoice(targetLang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => {
        if (myToken !== playbackToken) {
          window.speechSynthesis.cancel();
          finish(false);
          return;
        }
        options.onStart?.();
      };
      utterance.onend = () => finish(true);
      utterance.onerror = () => {
        if (myToken === playbackToken) {
          options.onError?.('Suara browser tidak tersedia di perangkat ini.');
        }
        finish(false);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

async function tryPlayStaticAudioUrl(
  audioUrl: string,
  rate: number,
  myToken: number,
  options: SpeakOptions
): Promise<boolean> {
  if (typeof Audio === 'undefined') return false;

  const trimmed = audioUrl.trim();
  if (!trimmed) return false;

  const audio = new Audio(trimmed) as HTMLAudioElement & {
    preservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  audio.preservesPitch = true;
  audio.webkitPreservesPitch = true;
  audio.playbackRate = Math.max(0.65, Math.min(1.6, rate));
  currentAudioElement = audio;

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const cleanup = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (currentAudioElement === audio) {
        currentAudioElement = null;
      }
      if (ok && myToken === playbackToken) {
        options.onEnd?.();
      }
      resolve(ok);
    };

    audio.onended = () => cleanup(true);
    audio.onerror = () => cleanup(false);
    audio.onpause = () => {
      if (myToken !== playbackToken) {
        cleanup(true);
      }
    };

    audio
      .play()
      .then(() => {
        if (myToken !== playbackToken) {
          audio.pause();
          cleanup(true);
          return;
        }
        options.onStart?.();
      })
      .catch(() => {
        cleanup(false);
      });
  });
}

/**
 * Play Mandarin or Indonesian speech with ZERO paid /api/tts usage:
 * 1. Prioritize static recording from `audioUrl` when provided and playable.
 * 2. Seamlessly fall back to free browser Web Speech API (zh-CN / id-ID).
 */
export async function playMandarinAudio(
  text: string,
  audioUrl?: string,
  options: SpeakOptions = {}
): Promise<void> {
  stopAllAudio();
  const myToken = playbackToken;

  const {
    rate = 1.0,
    lang = 'zh-CN',
    onLoading,
    onStart,
    onEnd,
    onError,
  } = options;

  const normalizedLang = normalizeBrowserSpeechLang(lang);
  const resolvedRate =
    normalizedLang === 'zh-CN' && rate < 0.8
      ? Math.max(0.68, rate)
      : Math.max(0.65, Math.min(1.6, rate));

  onLoading?.();

  if (audioUrl && audioUrl.trim().length > 0) {
    const playedStatic = await tryPlayStaticAudioUrl(
      audioUrl,
      resolvedRate,
      myToken,
      options
    );
    if (playedStatic || myToken !== playbackToken) {
      if (myToken !== playbackToken) {
        onEnd?.();
      }
      return;
    }
  }

  // Fallback to free browser Web Speech API (zh-CN / id-ID)
  await playBrowserSpeech(
    text,
    {
      lang: normalizedLang,
      rate: resolvedRate,
      onStart,
      onEnd,
      onError,
    },
    myToken
  );
}
