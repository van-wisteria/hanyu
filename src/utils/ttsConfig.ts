export type GeminiTtsVoice = 'Puck' | 'Kore' | 'Zephyr' | 'Charon' | 'Fenrir';

export type TtsStylePreset =
  | 'mandarin_tutor'
  | 'mandarin_slow'
  | 'mandarin_dialogue_female'
  | 'mandarin_dialogue_male'
  | 'indonesian_podcast';

export interface TtsRequestPayload {
  text: string;
  language: 'cmn-CN' | 'id-ID';
  voice: GeminiTtsVoice;
  stylePreset: TtsStylePreset;
  stylePrompt: string;
}

export const ALLOWED_TTS_VOICES: readonly GeminiTtsVoice[] = [
  'Puck',
  'Kore',
  'Zephyr',
  'Charon',
  'Fenrir',
] as const;

export const TTS_MAX_TEXT_LENGTH = 2000;

export const TTS_STYLE_PROMPTS: Record<TtsStylePreset, string> = {
  mandarin_tutor:
    'Warm, friendly Mandarin language teacher speaking clearly with crisp, accurate Chinese tones.',
  mandarin_slow:
    'Patient Mandarin language teacher speaking slowly and clearly, articulating each Chinese syllable and tone distinctly for beginners.',
  mandarin_dialogue_female:
    'Bright, natural young female Mandarin speaker in a friendly everyday conversation with clear pronunciation.',
  mandarin_dialogue_male:
    'Friendly, natural young male Mandarin speaker in an everyday conversation with clear pronunciation.',
  indonesian_podcast:
    'Warm, cheerful, expressive Indonesian podcast host (Bao Laoshi) explaining Mandarin concepts casually, clearly, and enthusiastically.',
};

/**
 * Normalize browser language tags (e.g. zh-CN, id-ID) to Gemini TTS BCP-47 tags.
 */
export function normalizeTtsLanguage(rawLang?: unknown): 'cmn-CN' | 'id-ID' {
  if (typeof rawLang === 'string') {
    const lower = rawLang.trim().toLowerCase();
    if (lower.startsWith('id')) {
      return 'id-ID';
    }
  }
  return 'cmn-CN';
}

/**
 * Pick an expressive, distinct Gemini AI Studio voice for a dialogue speaker.
 */
export function getVoiceForSpeaker(
  speakerName?: string,
  speakerCode?: 'A' | 'B'
): { voice: GeminiTtsVoice; stylePreset: TtsStylePreset } {
  const lower = (speakerName || '').toLowerCase();
  if (lower.includes('bao') || lower.includes('laoshi') || speakerCode === 'B') {
    return { voice: 'Puck', stylePreset: 'mandarin_tutor' };
  }
  if (lower.includes('lina') || lower.includes('mei') || lower.includes('siti')) {
    return { voice: 'Kore', stylePreset: 'mandarin_dialogue_female' };
  }
  if (lower.includes('budi') || lower.includes('andi') || lower.includes('wang')) {
    return { voice: 'Fenrir', stylePreset: 'mandarin_dialogue_male' };
  }
  return { voice: 'Kore', stylePreset: 'mandarin_dialogue_female' };
}

/**
 * Validate and sanitize incoming /api/tts payloads on the server.
 */
export function sanitizeTtsRequest(
  body: unknown
): { ok: true; data: TtsRequestPayload } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Format permintaan suara tidak valid.' };
  }

  const raw = body as Record<string, unknown>;
  const rawText = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (!rawText) {
    return { ok: false, error: 'Teks untuk dibacakan tidak boleh kosong.' };
  }

  const text = rawText.slice(0, TTS_MAX_TEXT_LENGTH);
  const language = normalizeTtsLanguage(raw.lang);

  const rawVoice = typeof raw.voice === 'string' ? raw.voice.trim() : '';
  const voice: GeminiTtsVoice = (ALLOWED_TTS_VOICES as readonly string[]).includes(rawVoice)
    ? (rawVoice as GeminiTtsVoice)
    : 'Puck';

  const rawPreset = typeof raw.stylePreset === 'string' ? raw.stylePreset.trim() : '';
  const defaultPreset: TtsStylePreset =
    language === 'id-ID' ? 'indonesian_podcast' : 'mandarin_tutor';
  const stylePreset: TtsStylePreset =
    rawPreset in TTS_STYLE_PROMPTS ? (rawPreset as TtsStylePreset) : defaultPreset;

  return {
    ok: true,
    data: {
      text,
      language,
      voice,
      stylePreset,
      stylePrompt: TTS_STYLE_PROMPTS[stylePreset],
    },
  };
}

export type GeminiTtsModel = 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';

export function buildTtsCacheKey(payload: Pick<TtsRequestPayload, 'text' | 'language' | 'voice' | 'stylePreset'>): string {
  return `${payload.language}|${payload.voice}|${payload.stylePreset}|${payload.text}`;
}

/**
 * Determine model failover order for a TTS request, spreading podcast vs short clip load
 * across both free-tier Gemini 3.8 TTS pools and skipping any model currently in 429 cooldown.
 */
export function getTtsModelOrder(
  stylePreset: TtsStylePreset,
  cooldownUntilByModel: Partial<Record<GeminiTtsModel, number>> = {},
  nowMs: number = Date.now()
): GeminiTtsModel[] {
  const baseOrder: GeminiTtsModel[] =
    stylePreset === 'indonesian_podcast'
      ? ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
      : ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];

  const ready: GeminiTtsModel[] = [];
  const cooling: GeminiTtsModel[] = [];

  for (const model of baseOrder) {
    const until = cooldownUntilByModel[model] ?? 0;
    if (until > nowMs) {
      cooling.push(model);
    } else {
      ready.push(model);
    }
  }

  return [...ready, ...cooling];
}

