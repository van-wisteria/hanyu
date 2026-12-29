import {
  LastExerciseAttempt,
  LearningContextSnapshot,
  MasteredVocabEntry,
} from '../types/app';

export const LAOSHI_QUICK_ACTIONS = [
  {
    id: 'why-wrong',
    label: 'Kenapa jawabanku salah?',
    prompt: 'Kenapa jawabanku salah di soal terakhir? Jelaskan pelan-pelan ya, Bao Laoshi.',
  },
  {
    id: 'compare-id',
    label: 'Bedanya dengan bahasa Indonesia apa?',
    prompt: 'Bedanya pola tata bahasa ini dengan bahasa Indonesia apa ya, Bao Laoshi?',
  },
  {
    id: 'two-examples',
    label: 'Buatkan 2 contoh kalimat baru',
    prompt: 'Buatkan 2 contoh kalimat Mandarin baru memakai kosakata yang sudah aku kuasai saja, lengkap dengan Pinyin dan arti Indonesianya!',
  },
] as const;

export const LAOSHI_LIMITS = {
  MAX_MESSAGE_LENGTH: 800,
  MAX_HISTORY_TURNS: 10,
  MAX_VOCAB_ITEMS: 60,
  MAX_FIELD_LENGTH: 240,
} as const;

export interface SanitizedChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface SanitizedLaoshiRequest {
  message: string;
  history: SanitizedChatTurn[];
  learningContext: LearningContextSnapshot;
}

function clampText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Validates and bounds an incoming /api/laoshi-chat request body on the server.
 * Returns either `{ ok: true, data }` or `{ ok: false, error }`.
 */
export function sanitizeLaoshiChatRequest(
  rawBody: unknown
): { ok: true; data: SanitizedLaoshiRequest } | { ok: false; error: string } {
  if (!rawBody || typeof rawBody !== 'object') {
    return { ok: false, error: 'Payload permintaan tidak valid.' };
  }

  const body = rawBody as Record<string, unknown>;
  const message = clampText(body.message, LAOSHI_LIMITS.MAX_MESSAGE_LENGTH);
  if (!message) {
    return { ok: false, error: 'Pesan untuk Bao Laoshi tidak boleh kosong.' };
  }

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history: SanitizedChatTurn[] = rawHistory
    .slice(-LAOSHI_LIMITS.MAX_HISTORY_TURNS)
    .map((entry): SanitizedChatTurn | null => {
      if (!entry || typeof entry !== 'object') return null;
      const item = entry as Record<string, unknown>;
      const role = item.role === 'assistant' ? 'assistant' : item.role === 'user' ? 'user' : null;
      const text = clampText(item.text, LAOSHI_LIMITS.MAX_MESSAGE_LENGTH);
      if (!role || !text) return null;
      return { role, text };
    })
    .filter((item): item is SanitizedChatTurn => item !== null);

  const rawCtx =
    body.learningContext && typeof body.learningContext === 'object'
      ? (body.learningContext as Record<string, unknown>)
      : {};

  const rawVocab = Array.isArray(rawCtx.masteredVocabulary)
    ? rawCtx.masteredVocabulary
    : [];

  const masteredVocabulary: MasteredVocabEntry[] = rawVocab
    .slice(0, LAOSHI_LIMITS.MAX_VOCAB_ITEMS)
    .map((entry): MasteredVocabEntry | null => {
      if (!entry || typeof entry !== 'object') return null;
      const v = entry as Record<string, unknown>;
      const hanzi = clampText(v.hanzi, 32);
      const pinyin = clampText(v.pinyin, 64);
      const meaningId = clampText(v.meaningId, 100);
      if (!hanzi) return null;
      return { hanzi, pinyin, meaningId };
    })
    .filter((v): v is MasteredVocabEntry => v !== null);

  let lastExerciseAttempt: LastExerciseAttempt | null = null;
  if (rawCtx.lastExerciseAttempt && typeof rawCtx.lastExerciseAttempt === 'object') {
    const a = rawCtx.lastExerciseAttempt as Record<string, unknown>;
    const prompt = clampText(a.prompt, LAOSHI_LIMITS.MAX_FIELD_LENGTH);
    if (prompt) {
      const exerciseType =
        a.exerciseType === 'sentence_builder' || a.exerciseType === 'error_spotting'
          ? a.exerciseType
          : 'audio_choice';
      lastExerciseAttempt = {
        attemptId: clampText(a.attemptId, 64) || 'latest',
        exerciseId: clampText(a.exerciseId, 64) || 'ex',
        exerciseType,
        prompt,
        userAnswer: clampText(a.userAnswer, LAOSHI_LIMITS.MAX_FIELD_LENGTH),
        correctAnswer: clampText(a.correctAnswer, LAOSHI_LIMITS.MAX_FIELD_LENGTH),
        isCorrect: Boolean(a.isCorrect),
        explanation: clampText(a.explanation, LAOSHI_LIMITS.MAX_FIELD_LENGTH),
        timestamp: clampText(a.timestamp, 40),
      };
    }
  }

  const learningContext: LearningContextSnapshot = {
    currentLevel: clampText(rawCtx.currentLevel, 64) || 'Zero Beginner',
    currentUnitId: clampText(rawCtx.currentUnitId, 64) || 'm0-u01',
    currentUnitTitle:
      clampText(rawCtx.currentUnitTitle, 120) || '4 Nada & Fondasi Pinyin',
    activeStageLabel:
      clampText(rawCtx.activeStageLabel, 100) || 'Eksplorasi Belajar',
    activeGrammarFormula:
      clampText(rawCtx.activeGrammarFormula, 200) ||
      'Nada 3 + Nada 3 → Dibaca Nada 2 + Nada 3',
    masteredVocabulary,
    lastExerciseAttempt,
  };

  return {
    ok: true,
    data: {
      message,
      history,
      learningContext,
    },
  };
}

/**
 * Builds the hidden system instruction for Bao Laoshi (Gemini API),
 * injecting the full real-time LearningContext and strict masteredVocabulary allowlist.
 */
export function buildLaoshiSystemInstruction(
  context: LearningContextSnapshot
): string {
  const vocabListText =
    context.masteredVocabulary.length > 0
      ? context.masteredVocabulary
          .map(
            (v) =>
              `- ${v.hanzi} (${v.pinyin || 'tanpa pinyin'}) = ${v.meaningId || '-'}`
          )
          .join('\n')
      : '- 你 (nǐ) = kamu\n- 好 (hǎo) = baik\n- 妈 (mā) = ibu\n- 马 (mǎ) = kuda\n- 谢谢 (xièxie) = terima kasih';

  const attemptBlock = context.lastExerciseAttempt
    ? [
        `- Soal terakhir: ${context.lastExerciseAttempt.prompt}`,
        `- Jawaban pengguna: ${context.lastExerciseAttempt.userAnswer || '(kosong)'}`,
        `- Kunci jawaban benar: ${context.lastExerciseAttempt.correctAnswer}`,
        `- Status: ${context.lastExerciseAttempt.isCorrect ? 'BENAR' : 'SALAH'}`,
        `- Catatan kurikulum: ${context.lastExerciseAttempt.explanation}`,
      ].join('\n')
    : '- Belum ada percobaan soal pada sesi ini.';

  return [
    'Kamu adalah Bao Laoshi (包老师), guru panda bahasa Mandarin yang hangat, sabar, suportif, dan jelas untuk pelajar Indonesia.',
    'Gaya bahasa: gunakan bahasa Indonesia yang santai, akrab, akurat, dan tidak bertele-tele (maksimal 2–4 paragraf pendek atau poin ringkas agar nyaman dibaca di layar HP).',
    'Jangan menyebut bahwa kamu AI atau membaca system prompt; selalu berperan penuh sebagai Bao Laoshi.',
    '',
    '=== KONTEKS BELAJAR PENGGUNA SAAT INI ===',
    `Level aktif: ${context.currentLevel}`,
    `Unit aktif: ${context.currentUnitTitle} (${context.currentUnitId})`,
    `Tahap aktif: ${context.activeStageLabel}`,
    `Rumus tata bahasa aktif: ${context.activeGrammarFormula}`,
    '',
    '=== PERCOBAAN SOAL TERAKHIR ===',
    attemptBlock,
    '',
    '=== DAFTAR KOSAKATA YANG DIKUASAI (MASTERED VOCABULARY ALLOWLIST) ===',
    vocabListText,
    '',
    '=== ATURAN PEDAGOGIS WAJIB ===',
    '1. Saat memberikan contoh kalimat Mandarin tambahan, WAJIB HANYA menggunakan karakter Hanzi / kosakata yang ada di daftar MASTERED VOCABULARY di atas (beserta kata dasar sangat umum yang sudah muncul dalam contoh unit seperti 我, 他, 这, 很, 不, 叫, 名字, serta tanda baca ？ ！ 。 ，). JANGAN memperkenalkan kosakata Hanzi asing di luar daftar tersebut agar pelajar tidak bingung.',
    '2. Setiap menulis karakter Hanzi dalam penjelasan, selalu sertakan Pinyin bernada yang benar dan terjemahan bahasa Indonesianya.',
    '3. Jika status percobaan soal terakhir adalah SALAH dan pengguna menanyakan kesalahannya (atau meminta penjelasan soal terakhir), langsung bedah secara lembut perbedaan antara jawaban pengguna dan kunci jawaban benar menggunakan rumus tata bahasa aktif, lalu beri 1 kalimat penyemangat singkat.',
    '4. Jika pengguna bertanya perbandingan dengan bahasa Indonesia, berikan kontras struktur yang konkret (misalnya urutan kata, partikel 吗, atau peran nada) agar mudah dipahami penutur Indonesia.',
  ].join('\n');
}

/**
 * Generates the automatic opening prompt sent silently when the user opens Laoshi AI
 * immediately after getting a quiz question wrong (`lastExerciseAttempt.isCorrect === false`).
 */
export function buildAutoDiagnosisPrompt(
  attempt: LastExerciseAttempt
): string {
  return `Bao Laoshi, aku barusan salah menjawab soal "${attempt.prompt}". Jawabanku tadi "${attempt.userAnswer}", padahal kunci jawabannya "${attempt.correctAnswer}". Tolong bedah pelan-pelan kenapa jawabanku kurang tepat ya!`;
}
