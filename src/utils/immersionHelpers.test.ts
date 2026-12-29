import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllCheckpointsCleared,
  checkCheckpointAnswer,
  getActiveDialogueIndex,
  getActiveDialogueLine,
  getEffectiveImmersionDuration,
  getTriggeredCheckpoint,
} from './immersionHelpers';
import { DialogueSubtitleLine, VideoCheckpoint } from '../types/app';

const SAMPLE_DIALOGUE: DialogueSubtitleLine[] = [
  {
    id: 'l1',
    start: 0,
    end: 4,
    speaker: 'A',
    speakerName: 'Lina',
    speakerRole: 'Pelajar',
    hanzi: '你好！',
    pinyin: 'Nǐ hǎo!',
    meaningId: 'Halo!',
    tokens: [{ hanzi: '你好', pinyin: 'nǐ hǎo', meaningId: 'halo' }],
  },
  {
    id: 'l2',
    start: 4,
    end: 8,
    speaker: 'B',
    speakerName: 'Bao Laoshi',
    speakerRole: 'Guru',
    hanzi: '你好！妈妈好！',
    pinyin: 'Nǐ hǎo! Māma hǎo!',
    meaningId: 'Halo! Halo Mama!',
    tokens: [{ hanzi: '妈妈', pinyin: 'māma', meaningId: 'mama' }],
  },
];

const SAMPLE_CHECKPOINTS: VideoCheckpoint[] = [
  {
    id: 'cp-2',
    pauseAtSeconds: 16,
    question: 'Q2',
    options: ['A', 'B'],
    correctIndex: 1,
    explanation: 'Exp 2',
  },
  {
    id: 'cp-1',
    pauseAtSeconds: 8,
    question: 'Q1',
    options: ['A', 'B'],
    correctIndex: 0,
    explanation: 'Exp 1',
  },
];

test('getActiveDialogueLine resolves exact segment and end boundary', () => {
  assert.equal(getActiveDialogueLine(SAMPLE_DIALOGUE, 0)?.id, 'l1');
  assert.equal(getActiveDialogueLine(SAMPLE_DIALOGUE, 3.9)?.id, 'l1');
  assert.equal(getActiveDialogueLine(SAMPLE_DIALOGUE, 4)?.id, 'l2');
  assert.equal(getActiveDialogueLine(SAMPLE_DIALOGUE, 12)?.id, 'l2');
  assert.equal(getActiveDialogueIndex(SAMPLE_DIALOGUE, 5), 1);
  assert.equal(getActiveDialogueLine([], 2), null);
});

test('getTriggeredCheckpoint triggers earliest uncleared checkpoint at pauseAtSeconds', () => {
  assert.equal(getTriggeredCheckpoint(SAMPLE_CHECKPOINTS, 7.5, []), null);
  assert.equal(getTriggeredCheckpoint(SAMPLE_CHECKPOINTS, 8, [])?.id, 'cp-1');
  assert.equal(getTriggeredCheckpoint(SAMPLE_CHECKPOINTS, 10, ['cp-1']), null);
  assert.equal(getTriggeredCheckpoint(SAMPLE_CHECKPOINTS, 16, ['cp-1'])?.id, 'cp-2');
  assert.equal(getTriggeredCheckpoint(SAMPLE_CHECKPOINTS, 20, ['cp-1', 'cp-2']), null);
});

test('checkCheckpointAnswer and areAllCheckpointsCleared validate completion', () => {
  assert.equal(checkCheckpointAnswer(SAMPLE_CHECKPOINTS[1], 0), true);
  assert.equal(checkCheckpointAnswer(SAMPLE_CHECKPOINTS[1], 1), false);
  assert.equal(areAllCheckpointsCleared(SAMPLE_CHECKPOINTS, ['cp-1']), false);
  assert.equal(areAllCheckpointsCleared(SAMPLE_CHECKPOINTS, ['cp-1', 'cp-2']), true);
});

test('getEffectiveImmersionDuration respects dialogue end and explicit duration', () => {
  assert.equal(getEffectiveImmersionDuration(24, SAMPLE_DIALOGUE), 24);
  assert.equal(getEffectiveImmersionDuration(4, SAMPLE_DIALOGUE), 8);
});
