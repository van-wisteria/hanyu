import { DialogueSubtitleLine, VideoCheckpoint } from '../types/app';

/**
 * Returns the active dialogue subtitle line matching `currentTime` (in seconds).
 * Falls back to the closest previous line when between segments or at the exact end.
 */
export function getActiveDialogueLine(
  dialogue: DialogueSubtitleLine[],
  currentTime: number
): DialogueSubtitleLine | null {
  if (!dialogue.length) return null;

  const clamped = Math.max(0, currentTime);
  const directMatch = dialogue.find(
    (line) => clamped >= line.start && clamped < line.end
  );
  if (directMatch) return directMatch;

  // At or past the final line end, keep displaying the final line
  const lastLine = dialogue[dialogue.length - 1];
  if (clamped >= lastLine.end) {
    return lastLine;
  }

  // Before the first line start
  return dialogue[0];
}

/**
 * Returns the index of the active dialogue line, or 0 if dialogue is non-empty.
 */
export function getActiveDialogueIndex(
  dialogue: DialogueSubtitleLine[],
  currentTime: number
): number {
  const active = getActiveDialogueLine(dialogue, currentTime);
  if (!active) return -1;
  return dialogue.findIndex((line) => line.id === active.id);
}

/**
 * Checks whether playback has reached or crossed any uncompleted checkpoint.
 * Returns the earliest uncompleted checkpoint whose `pauseAtSeconds <= currentTime`.
 */
export function getTriggeredCheckpoint(
  checkpoints: VideoCheckpoint[],
  currentTime: number,
  completedCheckpointIds: readonly string[]
): VideoCheckpoint | null {
  if (!checkpoints.length) return null;

  const sorted = [...checkpoints].sort(
    (a, b) => a.pauseAtSeconds - b.pauseAtSeconds
  );

  for (const cp of sorted) {
    if (
      !completedCheckpointIds.includes(cp.id) &&
      currentTime >= cp.pauseAtSeconds
    ) {
      return cp;
    }
  }
  return null;
}

/**
 * Evaluates a user's selected option against a VideoCheckpoint.
 */
export function checkCheckpointAnswer(
  checkpoint: VideoCheckpoint,
  selectedIndex: number
): boolean {
  return selectedIndex === checkpoint.correctIndex;
}

/**
 * Returns true if every checkpoint in the immersion stage has been completed.
 */
export function areAllCheckpointsCleared(
  checkpoints: VideoCheckpoint[],
  completedCheckpointIds: readonly string[]
): boolean {
  return checkpoints.every((cp) => completedCheckpointIds.includes(cp.id));
}

/**
 * Computes effective duration from either explicit durationSeconds or the final dialogue line's end.
 */
export function getEffectiveImmersionDuration(
  durationSeconds: number,
  dialogue: DialogueSubtitleLine[]
): number {
  const lastEnd = dialogue.reduce((max, line) => Math.max(max, line.end), 0);
  return Math.max(durationSeconds, lastEnd, 1);
}
