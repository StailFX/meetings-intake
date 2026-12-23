import { Button, ProgressBar } from '@replica/ui'
import type * as audioApi from '../../../audioApi'
import { pluralizeRu } from '../model/format'

export function AudioDraftsBanner({
  audioJobs,
  cancellingJobIds,
  onOpenAudioJob,
  onCancelAudioJob,
}: {
  audioJobs: audioApi.JobSummary[]
  cancellingJobIds?: readonly string[]
  onOpenAudioJob?: (jobId: string) => void
  onCancelAudioJob?: (jobId: string) => void
}) {
  return (
    <div className="ri-audio-drafts" aria-label="Фоновое распознавание аудио">
      {audioJobs.map((job) => {
        const label = job.fileName || 'Аудиозапись'
        const statusKind = job.status === 'failed' ? 'failed' : job.status === 'done' ? 'ready' : 'transcribing'
        const statusText = job.status === 'done'
          ? `Готова к проверке${job.segmentCount ? ` · ${pluralizeRu(job.segmentCount, 'реплика', 'реплики', 'реплик')}` : ''}`
          : job.status === 'failed'
            ? 'Ошибка распознавания'
            : job.status === 'processing'
              ? `Распознаётся… ${job.progress}%`
              : 'В очереди на распознавание…'
        return (
          <div key={job.jobId} className="ri-audio-draft-row">
            <div className="ri-audio-draft-head">
              <strong>{label}</strong>
              <span className="ri-status-badge" data-status={statusKind}>{statusText}</span>
            </div>
            {(job.status === 'queued' || job.status === 'processing') && (
              <ProgressBar
                height={8}
                tone="pine"
                label={statusText}
                value={job.status === 'processing' ? job.progress : undefined}
              />
            )}
            <div className="ri-inline-actions">
              {job.status !== 'failed' && onOpenAudioJob && (
                <Button type="button" variant="secondary" size="sm" onClick={() => onOpenAudioJob(job.jobId)}>
                  {job.status === 'done' ? 'Проверить спикеров' : 'Открыть черновик'}
                </Button>
              )}
              {onCancelAudioJob && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={cancellingJobIds?.includes(job.jobId)}
                  onClick={() => onCancelAudioJob(job.jobId)}
                >
                  {job.status === 'failed' ? 'Убрать' : 'Отменить'}
                </Button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
