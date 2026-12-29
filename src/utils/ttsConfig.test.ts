import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TTS_MAX_TEXT_LENGTH,
  buildTtsCacheKey,
  getTtsModelOrder,
  getVoiceForSpeaker,
  normalizeTtsLanguage,
  sanitizeTtsRequest,
} from './ttsConfig';

test('normalizeTtsLanguage maps Indonesian and Mandarin BCP-47 tags accurately', () => {
  assert.equal(normalizeTtsLanguage('id-ID'), 'id-ID');
  assert.equal(normalizeTtsLanguage('id'), 'id-ID');
  assert.equal(normalizeTtsLanguage('zh-CN'), 'cmn-CN');
  assert.equal(normalizeTtsLanguage(undefined), 'cmn-CN');
});

test('getVoiceForSpeaker assigns distinct neural voices for Bao Laoshi, Lina, and Budi', () => {
  assert.equal(getVoiceForSpeaker('Bao Laoshi', 'B').voice, 'Puck');
  assert.equal(getVoiceForSpeaker('Lina', 'A').voice, 'Kore');
  assert.equal(getVoiceForSpeaker('Budi', 'A').voice, 'Fenrir');
});

test('getTtsModelOrder spreads podcast and clip load and skips models in 429 cooldown', () => {
  assert.deepEqual(getTtsModelOrder('indonesian_podcast'), [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
  ]);
  assert.deepEqual(getTtsModelOrder('mandarin_tutor'), [
    'gemini-3.8-flash-lite-tts',
    'gemini-3.8-flash-tts',
  ]);
  assert.deepEqual(
    getTtsModelOrder(
      'mandarin_tutor',
      { 'gemini-3.8-flash-lite-tts': 10_000 },
      5_000
    ),
    ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts']
  );
});

test('sanitizeTtsRequest rejects empty text, clamps length, and defaults invalid voices safely', () => {
  const empty = sanitizeTtsRequest({ text: '   ' });
  assert.equal(empty.ok, false);

  const valid = sanitizeTtsRequest({
    text: '你好！',
    lang: 'zh-CN',
    voice: 'Kore',
    stylePreset: 'mandarin_slow',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.language, 'cmn-CN');
    assert.equal(valid.data.voice, 'Kore');
    assert.equal(valid.data.stylePreset, 'mandarin_slow');
  }

  const clamped = sanitizeTtsRequest({
    text: 'A'.repeat(TTS_MAX_TEXT_LENGTH + 200),
    lang: 'id-ID',
    voice: 'UnknownVoice',
  });
  assert.equal(clamped.ok, true);
  if (clamped.ok) {
    assert.equal(clamped.data.text.length, TTS_MAX_TEXT_LENGTH);
    assert.equal(clamped.data.voice, 'Puck');
    assert.equal(clamped.data.language, 'id-ID');
    assert.equal(clamped.data.stylePreset, 'indonesian_podcast');
    assert.ok(buildTtsCacheKey(clamped.data).startsWith('id-ID|Puck|indonesian_podcast|'));
  }
});
