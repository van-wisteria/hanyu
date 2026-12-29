import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAutoDiagnosisPrompt,
  buildLaoshiSystemInstruction,
  LAOSHI_LIMITS,
  sanitizeLaoshiChatRequest,
} from './laoshiPrompt';
import { LearningContextSnapshot } from '../types/app';

const SAMPLE_CONTEXT: LearningContextSnapshot = {
  currentLevel: 'HSK 1',
  currentUnitId: 'hsk1-u01',
  currentUnitTitle: 'Bertanya Tanpa Panik dengan 吗',
  activeStageLabel: 'Tahap 4 · Produksi Aktif',
  activeGrammarFormula: 'Kalimat Pernyataan + 吗 (ma) + ？',
  masteredVocabulary: [
    { hanzi: '吗', pinyin: 'ma', meaningId: 'partikel tanya (apakah)' },
    { hanzi: '老师', pinyin: 'lǎoshī', meaningId: 'guru' },
    { hanzi: '学生', pinyin: 'xuésheng', meaningId: 'pelajar' },
  ],
  lastExerciseAttempt: {
    attemptId: 'att-1',
    exerciseId: 'hsk1u1-ex7',
    exerciseType: 'error_spotting',
    prompt: 'Temukan kesalahan pada 你叫什么名字吗？',
    userAnswer: 'Ganti 吗 menjadi 是',
    correctAnswer: 'Hapus 吗 (你叫什么名字？)',
    isCorrect: false,
    explanation: 'Jangan gabungkan 什么 dan 吗.',
    timestamp: '2026-12-27T10:00:00.000Z',
  },
};

test('buildLaoshiSystemInstruction injects full LearningContext and vocab allowlist', () => {
  const instruction = buildLaoshiSystemInstruction(SAMPLE_CONTEXT);
  assert.match(instruction, /Bao Laoshi/);
  assert.match(instruction, /HSK 1/);
  assert.match(instruction, /Bertanya Tanpa Panik dengan 吗/);
  assert.match(instruction, /Kalimat Pernyataan \+ 吗/);
  assert.match(instruction, /老师 \(lǎoshī\) = guru/);
  assert.match(instruction, /Status: SALAH/);
  assert.match(instruction, /WAJIB HANYA menggunakan karakter Hanzi/);
});

test('buildAutoDiagnosisPrompt references user mistake and correct answer', () => {
  const prompt = buildAutoDiagnosisPrompt(SAMPLE_CONTEXT.lastExerciseAttempt!);
  assert.match(prompt, /Ganti 吗 menjadi 是/);
  assert.match(prompt, /Hapus 吗/);
});

test('sanitizeLaoshiChatRequest rejects empty messages and bounds payload sizes', () => {
  const emptyResult = sanitizeLaoshiChatRequest({ message: '   ' });
  assert.equal(emptyResult.ok, false);

  const longMessage = 'a'.repeat(LAOSHI_LIMITS.MAX_MESSAGE_LENGTH + 200);
  const bigHistory = Array.from({ length: 20 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    text: `msg-${i}`,
  }));

  const valid = sanitizeLaoshiChatRequest({
    message: longMessage,
    history: bigHistory,
    learningContext: SAMPLE_CONTEXT,
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.message.length, LAOSHI_LIMITS.MAX_MESSAGE_LENGTH);
    assert.equal(valid.data.history.length, LAOSHI_LIMITS.MAX_HISTORY_TURNS);
    assert.equal(valid.data.learningContext.currentUnitId, 'hsk1-u01');
    assert.equal(valid.data.learningContext.lastExerciseAttempt?.isCorrect, false);
  }
});
