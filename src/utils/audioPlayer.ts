import {
  GeminiTtsVoice,
  TtsStylePreset,
  buildTtsCacheKey,
  normalizeTtsLanguage,
} from './ttsConfig';

let currentAudioElement: HTMLAudioElement | null = null;
let playbackToken = 0;

// Bounded client-side Blob URL cache + persistent CacheStorage so reloads never re-spend quota
const MAX_CLIENT_AUDIO_CACHE = 80;
const BROWSER_TTS_CACHE_NAME = 'hanyu-tts-wav-v1';
const clientAudioUrlCache = new Map<string, string>();
const clientInFlightFetches = new Map<string, Promise<string>>();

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

export interface FetchTtsParams {
  text: string;
  lang?: string;
  voice?: GeminiTtsVoice;
  stylePreset?: TtsStylePreset;
}

function getPersistentCacheRequestUrl(cacheKey: string): string {
  return `https://hanyu-tts-cache.local/${encodeURIComponent(cacheKey)}`;
}

async function readPersistentAudioBlob(cacheKey: string): Promise<Blob | null> {
  if (typeof window === 'undefined' || !('caches' in window)) return null;
  try {
    const cache = await window.caches.open(BROWSER_TTS_CACHE_NAME);
    const matched = await cache.match(getPersistentCacheRequestUrl(cacheKey));
    if (!matched) return null;
    const blob = await matched.blob();
    return blob.size > 0 ? blob : null;
  } catch {
    return null;
  }
}

async function writePersistentAudioBlob(cacheKey: string, blob: Blob): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(BROWSER_TTS_CACHE_NAME);
    await cache.put(
      getPersistentCacheRequestUrl(cacheKey),
      new Response(blob, {
        headers: { 'Content-Type': 'audio/wav' },
      })
    );
  } catch {
    // Ignore storage quota / private-browsing CacheStorage restrictions
  }
}

function storeClientAudioUrl(key: string, blobUrl: string): void {
  if (clientAudioUrlCache.has(key)) {
    clientAudioUrlCache.delete(key);
  }
  clientAudioUrlCache.set(key, blobUrl);
  if (clientAudioUrlCache.size > MAX_CLIENT_AUDIO_CACHE) {
    const oldestKey = clientAudioUrlCache.keys().next().value;
    if (oldestKey) {
      const oldestUrl = clientAudioUrlCache.get(oldestKey);
      clientAudioUrlCache.delete(oldestKey);
      if (oldestUrl) {
        try {
          URL.revokeObjectURL(oldestUrl);
        } catch {
          // ignore revoke errors
        }
      }
    }
  }
}

/**
 * Stop any active audio playback and invalidate any in-flight play request.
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

/**
 * Fetch (or retrieve from memory / persistent browser cache) a natural Gemini AI Studio TTS WAV Blob URL.
 */
export async function fetchTtsAudioUrl(params: FetchTtsParams): Promise<string> {
  const cleanText = params.text.trim();
  if (!cleanText) {
    throw new Error('Teks audio kosong.');
  }

  const language = normalizeTtsLanguage(params.lang);
  const voice: GeminiTtsVoice = params.voice ?? 'Puck';
  const stylePreset: TtsStylePreset =
    params.stylePreset ?? (language === 'id-ID' ? 'indonesian_podcast' : 'mandarin_tutor');

  const cacheKey = buildTtsCacheKey({
    text: cleanText,
    language,
    voice,
    stylePreset,
  });

  const cachedUrl = clientAudioUrlCache.get(cacheKey);
  if (cachedUrl) {
    storeClientAudioUrl(cacheKey, cachedUrl);
    return cachedUrl;
  }

  const existingPromise = clientInFlightFetches.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const fetchPromise = (async () => {
    // 1. Check persistent browser CacheStorage before touching the network
    const persistedBlob = await readPersistentAudioBlob(cacheKey);
    if (persistedBlob) {
      const persistedUrl = URL.createObjectURL(persistedBlob);
      storeClientAudioUrl(cacheKey, persistedUrl);
      return persistedUrl;
    }

    // 2. Fetch natural neural WAV from /api/tts
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        lang: language,
        voice,
        stylePreset,
      }),
    });

    if (!res.ok) {
      let errMsg = 'Gagal memuat suara AI Studio.';
      try {
        const errJson = (await res.json()) as { error?: string };
        if (errJson?.error) errMsg = errJson.error;
      } catch {
        // non-JSON response
      }
      throw new Error(errMsg);
    }

    const blob = await res.blob();
    if (!blob || blob.size === 0) {
      throw new Error('File audio AI Studio kosong.');
    }

    void writePersistentAudioBlob(cacheKey, blob);
    const blobUrl = URL.createObjectURL(blob);
    storeClientAudioUrl(cacheKey, blobUrl);
    return blobUrl;
  })().finally(() => {
    clientInFlightFetches.delete(cacheKey);
  });

  clientInFlightFetches.set(cacheKey, fetchPromise);
  return fetchPromise;
}

/**
 * Play Mandarin (or Indonesian) speech using natural Gemini AI Studio TTS (/api/tts).
 * Slow mode reuses the same cached normal clip with pitch-preserving playbackRate to halve API usage.
 */
export async function playMandarinAudio(
  text: string,
  _legacyAudioUrl?: string,
  options: SpeakOptions = {}
): Promise<void> {
  stopAllAudio();
  const myToken = playbackToken;

  const {
    rate = 1.0,
    lang = 'zh-CN',
    voice = 'Puck',
    stylePreset,
    onLoading,
    onStart,
    onEnd,
    onError,
  } = options;

  const normalizedLang = normalizeTtsLanguage(lang);
  const isSlowMandarin = normalizedLang === 'cmn-CN' && rate < 0.8;
  // Reuse mandarin_tutor WAV for slow playback so Pelan never doubles Gemini RPM usage
  const resolvedStyle: TtsStylePreset =
    stylePreset && stylePreset !== 'mandarin_slow'
      ? stylePreset
      : normalizedLang === 'id-ID'
        ? 'indonesian_podcast'
        : 'mandarin_tutor';

  try {
    onLoading?.();
    const blobUrl = await fetchTtsAudioUrl({
      text,
      lang,
      voice,
      stylePreset: resolvedStyle,
    });

    // Abort if user started another sound or left the screen while audio was synthesizing
    if (myToken !== playbackToken) {
      onEnd?.();
      return;
    }

    if (typeof Audio === 'undefined') {
      onEnd?.();
      return;
    }

    const audio = new Audio(blobUrl) as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    audio.preservesPitch = true;
    audio.webkitPreservesPitch = true;
    audio.playbackRate = isSlowMandarin ? 0.74 : Math.max(0.65, Math.min(1.6, rate));
    currentAudioElement = audio;

    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (currentAudioElement === audio) {
          currentAudioElement = null;
        }
        onEnd?.();
        resolve();
      };

      audio.onended = finish;
      audio.onerror = finish;
      audio.onpause = () => {
        if (myToken !== playbackToken) {
          finish();
        }
      };

      audio
        .play()
        .then(() => {
          if (myToken !== playbackToken) {
            audio.pause();
            finish();
            return;
          }
          onStart?.();
        })
        .catch(() => {
          finish();
        });
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gagal memutar suara AI Studio.';
    if (myToken === playbackToken) {
      onError?.(message);
      onEnd?.();
    }
  }
}
