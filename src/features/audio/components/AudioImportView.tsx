import { useRef } from 'react'
import { Button, FileDropzone, ProgressBar } from '@replica/ui'
import { useAudioJob } from '../hooks/useAudioJob'
import {
  AUDIO_FILE_LIMIT,
  describeAudioStage,
  downloadRecording,
  timecode,
  type AudioImportProps,
} from '../model/format'
import { AudioTranscriptEditor } from './AudioTranscriptEditor'

export function AudioImportView({ children, meeting, ...rest }: AudioImportProps) {
  const firstLine = useRef<HTMLTextAreaElement>(null)
  const state = useAudioJob({ meeting, ...rest })
  const segments = state.job?.status === 'done' ? state.job.result.segments : []
  const { stage, percent } = describeAudioStage(state.cancelling, state.elapsed, state.job, state.progress)
  const saveButton = (fromTop: boolean) => <Button type="button" className="ri-primary" onClick={() => {
    state.setSaveFromTop(fromTop)
    void state.save()
  }}>Сохранить встречу</Button>
  const showErrorAbove = state.saveFromTop && state.retry !== 'cancel'
  const retryButton = state.retry && <Button variant="secondary" type="button" onClick={state.repeat}>Повторить</Button>
  const cancelButton = <Button variant="secondary" type="button" disabled={state.cancelling} onClick={() => void state.cancel()}>Отменить</Button>

  return <div className="ri-stack">
    {state.dialog}
    {!state.file && !state.job && state.elapsed === undefined && <>
      <p>Выберите файл или запишите встречу. Распознавание начнётся автоматически.</p>
      <FileDropzone label="Аудиофайл" accept=".wav,.mp3,.m4a,.ogg,.webm,.flac" maxSize={AUDIO_FILE_LIMIT}
        hint="WAV, MP3, M4A, OGG, WEBM или FLAC · до 100 МБ и 3 часов"
        onFiles={([selected]) => void state.upload(selected)}
        onReject={([issue]) => { state.begin(); state.setError(issue.message) }} />
      <Button variant="secondary" type="button" onClick={() => void state.record()}>Записать с микрофона</Button>
    </>}
    {state.elapsed !== undefined && state.elapsed >= 0 && <div className="ri-actions">
      <span role="timer">{timecode(state.elapsed)}</span>
      <Button variant="secondary" type="button" onClick={state.stop}>Остановить</Button>
    </div>}
    {state.file && (() => {
      const recordingFile = state.file
      return (
        <div className="ri-actions">
          <Button variant="secondary" type="button" onClick={() => downloadRecording(recordingFile)}>Скачать запись</Button>
        </div>
      )
    })()}
    {(state.file || state.job) && !segments.length && <span className="ri-file-name">{state.file?.name ?? state.job?.fileName ?? 'Аудиозапись'}</span>}
    {!state.error && (state.cancelling || state.elapsed === -1 || ((state.file || state.job) && !segments.length)) && (
      <div role="status">
        <ProgressBar label={stage} value={percent} height={14} tone="pine" />
      </div>
    )}
    {!!segments.length && !state.cancelling && <div className="ri-ready">
      <div role="status">
        <strong>Расшифровка готова</strong>
        <span className="ri-ready-name">{state.file?.name ?? state.job?.fileName ?? ''}</span>
      </div>
      <div className="ri-actions">
        <Button type="button" variant="secondary" onClick={() => {
          firstLine.current?.focus({ preventScroll: true })
          firstLine.current?.scrollIntoView({ block: 'center' })
        }}>Проверить реплики</Button>
        {saveButton(true)}
      </div>
    </div>}
    {!!segments.length && showErrorAbove && state.error && <p role="alert">{state.error}</p>}
    {!!segments.length && showErrorAbove && retryButton}
    {state.active && !segments.length && <div className="ri-actions">{cancelButton}</div>}
    {!segments.length && <p className="ri-muted">Проверьте расшифровку и сохраните встречу. Затем в карточке встречи подготовьте черновик протокола.</p>}
    {!segments.length && state.error && <p role="alert">{state.error}</p>}
    {!segments.length && retryButton}
    {children}
    {!!segments.length && (
      <AudioTranscriptEditor
        segments={segments}
        participants={meeting.participants}
        offset={state.offset}
        setOffset={state.setOffset}
        speakers={state.speakers}
        setSpeakers={state.setSpeakers}
        edits={state.edits}
        setEdits={state.setEdits}
        firstLineRef={firstLine}
      />
    )}
    {!!segments.length && !showErrorAbove && state.error && <p role="alert">{state.error}</p>}
    {!!segments.length && !state.cancelling && <div className="ri-actions">
      {!showErrorAbove && retryButton}
      {saveButton(false)}
      {cancelButton}
    </div>}
  </div>
}
