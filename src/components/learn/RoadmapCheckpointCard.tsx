import React from 'react';
import { Award, CheckCircle2, Flag, MessageCircle, Play } from 'lucide-react';
import { CheckpointNodeMeta } from '../../types/curriculum';
import { TactileButton } from '../ui/TactileButton';

interface RoadmapCheckpointCardProps {
  checkpoint: CheckpointNodeMeta;
  completedPrereqCount: number;
  status: 'not_started' | 'in_progress' | 'completed';
  hasPlayableCheckpoint?: boolean;
  onLaunchCheckpoint?: () => void;
}

export const RoadmapCheckpointCard: React.FC<RoadmapCheckpointCardProps> = ({
  checkpoint,
  completedPrereqCount,
  status,
  hasPlayableCheckpoint = false,
  onLaunchCheckpoint,
}) => {
  const totalPrereqs = checkpoint.prerequisiteUnitIds.length;
  const isCompleted = status === 'completed';
  const isUnlocked = totalPrereqs > 0 && completedPrereqCount >= totalPrereqs;

  return (
    <div
      className={`rounded-3xl border-2 p-3.5 space-y-3 ${
        isCompleted
          ? 'bg-honey-50 border-honey-400'
          : hasPlayableCheckpoint
            ? 'bg-honey-50/75 border-honey-300'
            : checkpoint.isLevelFinalExam
              ? 'bg-honey-50/70 border-honey-300 border-dashed'
              : 'bg-cream-50 border-cream-300 border-dashed'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-2xl border-2 border-b-4 flex items-center justify-center shrink-0 ${
            isCompleted
              ? 'bg-honey-500 border-honey-600 text-ink-900'
              : hasPlayableCheckpoint || checkpoint.isLevelFinalExam
                ? 'bg-honey-200 border-honey-400 text-honey-700'
                : 'bg-cream-200 border-cream-300 text-ink-500'
          }`}
        >
          {isCompleted ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : checkpoint.isLevelFinalExam ? (
            <Award className="w-5 h-5" />
          ) : (
            <Flag className="w-4 h-4" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold text-honey-700 uppercase tracking-wide">
              {checkpoint.isLevelFinalExam ? `Ujian Akhir ${checkpoint.cefrLevel}` : `Checkpoint ${checkpoint.cefrLevel}`}
            </p>
            <span className="text-[11px] font-semibold text-ink-500 tabular-nums shrink-0">
              {completedPrereqCount}/{totalPrereqs} unit
            </span>
          </div>

          <h4 className="text-sm font-extrabold text-ink-900 mt-0.5 leading-snug">
            {checkpoint.title}
          </h4>
          <p className="text-xs text-ink-600 mt-0.5 leading-relaxed">
            {checkpoint.canDoSummary}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] font-semibold text-ink-500">
            <span className="tabular-nums">{checkpoint.targetQuestionCount} soal terpadu</span>
            <span className="tabular-nums">~{checkpoint.estimatedMinutes} menit</span>
            {checkpoint.includesRoleplayMission && (
              <span className="inline-flex items-center gap-1 text-bamboo-700">
                <MessageCircle className="w-3 h-3" />
                Misi Roleplay
              </span>
            )}
            <span
              className={`ml-auto font-bold ${
                isCompleted
                  ? 'text-bamboo-700'
                  : hasPlayableCheckpoint
                    ? 'text-honey-700'
                    : 'text-ink-400'
              }`}
            >
              {isCompleted
                ? 'Lulus'
                : hasPlayableCheckpoint
                  ? 'Pos Siap'
                  : isUnlocked
                    ? 'Siap dirakit'
                    : 'Terkunci blok'}
            </span>
          </div>
        </div>
      </div>

      {hasPlayableCheckpoint && onLaunchCheckpoint && (
        <TactileButton
          variant={isCompleted ? 'bamboo' : 'honey'}
          size="sm"
          fullWidth
          onClick={onLaunchCheckpoint}
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>{isCompleted ? 'Ulangi Evaluasi' : 'Mulai Evaluasi'}</span>
        </TactileButton>
      )}
    </div>
  );
};
