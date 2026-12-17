import { createContext, type MutableRefObject, type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button, FileDropzone, ProgressBar, Select, TextArea } from '@replica/ui'
import { useConfirmAction } from './ConfirmAction'
import * as api from './audioApi'

export const AudioGuard = createContext<MutableRefObject<boolean> | null>(null)

const limit = 100 * 1024 * 1024
export function timecode(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .slice(seconds >= 3600 ? 0 : 1).map(n => String(n).padStart(2, '0')).join(':')
}

type Props = {
  children?: ReactNode
  meeting: api.MeetingFields
  resumeJobId?: string
  onSaved: (id: string) => void
  onActive: (active: boolean) => void
  onSaving: (busy: boolean) => void
  onJobChange?: () => void
  onResumeCleared?: () => void
}

function matchParticipant(name: string | undefined, participants: readonly string[]): string | undefined {
  const key = name?.trim().toLocaleLowerCase('ru')
  if (!key) return undefined
  return participants.find(participant => participant.trim().toLocaleLowerCase('ru') === key)
}

export function AudioImport({ children, meeting, resumeJobId, onSaved, onSaving, onActive, onJobChange, onResumeCleared }: Props) {
  const [file, setFile] = useState<File>()
  const [job, setJob] = useState<api.Job>()
  const [progress, setProgress] = useState(0)
  const [elapsed, setElapsed] = useState<number>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState<'record' | 'upload' | 'poll' | 'save' | 'cancel'>()
  const [polling, setPolling] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [speakers, setSpeakers] = useState<Record<string, string>>({})
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [offset, setOffset] = useState(0)
  const [saveFromTop, setSaveFromTop] = useState(false)
  const firstLine = useRef<HTMLTextAreaElement>(null)
  const operation = useRef<AbortController>()
  const recorder = useRef<MediaRecorder>()
  const timer = useRef<number>()

  const active = !!file || !!job || elapsed !== undefined
  useEffect(() => { onActive(active) }, [active, onActive])

  const guard = useContext(AudioGuard)
  const release = useRef<() => void>()
  useLayoutEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    if (guard) guard.current = true
    window.addEventListener('beforeunload', warn)
    release.current = () => {
      window.removeEventListener('beforeunload', warn)
      if (guard) guard.current = false
      release.current = undefined
    }
    return release.current
  }, [active, guard])

  function download(recording: File) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(recording)
    link.download = recording.name
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  function stop() {
    window.clearInterval(timer.current)
    const active = recorder.current
    if (active && active.state !== 'inactive') active.stop()
    active?.stream.getTracks().forEach(track => track.stop())
    recorder.current = undefined
  }

  useEffect(() => () => {
    operation.current?.abort()
    stop()
  }, [])

  function begin() {
    operation.current?.abort()
    operation.current = new AbortController()
    setError('')
    setRetry(undefined)
    return operation.current.signal
  }

  function failed(issue: unknown, action: typeof retry) {
    setError(issue instanceof Error ? issue.message : 'Не удалось обработать запись.')
    setRetry(action)
  }

  function acceptJob(next: api.Job) {
    setJob(next)
    onJobChange?.()
    if (next.status === 'failed') failed(new Error('Не удалось распознать речь. Проверьте запись.'), 'upload')
  }

  useEffect(() => {
    if (!resumeJobId || resumeJobId === currentJob.current?.jobId) return
    setFile(undefined)
    setEdits({})
    setSpeakers({})
    setOffset(0)
    void poll(resumeJobId)
  }, [resumeJobId])

  async function poll(id: string) {
    setPolling(true)
    const signal = begin()
    try {
      const next = await api.status(id, signal)
      if (!signal.aborted) acceptJob(next)
    } catch (issue) { if (!signal.aborted) failed(issue, 'poll') }
    finally { if (!signal.aborted) setPolling(false) }
  }

  useEffect(() => {
    if (!job || error || polling || cancelling || (job.status !== 'queued' && job.status !== 'processing')) return
    const timeout = window.setTimeout(() => void poll(job.jobId), 2000)
    return () => window.clearTimeout(timeout)
  }, [job, error, polling, cancelling])

  async function upload(selected: File) {
    const signal = begin()
    setJob(undefined)
    setProgress(0)
    if (!selected.size || selected.size > limit) {
      setFile(undefined)
      setError(selected.size ? 'Размер файла превышает 100 МБ.' : 'Запись пуста.')
      return
    }
    setFile(selected)
    try {
      const next = await api.upload(selected, signal, setProgress)
      if (!signal.aborted) acceptJob(next)
    } catch (issue) { if (!signal.aborted) failed(issue, 'upload') }
  }

  async function record() {
    const signal = begin()
    setElapsed(-1)
    let stream: MediaStream | undefined
    try {
      const type = ['audio/webm', 'audio/ogg', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t))
      if (!type) throw new Error()
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (signal.aborted) {
        stream.getTracks().forEach(track => track.stop())
        return
      }
      const active = new MediaRecorder(stream, { mimeType: type })
      recorder.current = active
      const chunks: Blob[] = []
      let size = 0
      let interrupted = false
      active.ondataavailable = ({ data }) => {
        chunks.push(data)
        size += data.size
        if (size >= limit && !signal.aborted) stop()
      }
      active.onerror = () => {
        if (signal.aborted) return
        // MediaRecorder delivers its final dataavailable before stop, even on error.
        interrupted = true
        stop()
      }
      active.onstop = () => {
        if (signal.aborted) return
        stop()
        setElapsed(undefined)
        const ext = type === 'audio/mp4' ? 'm4a' : type.split('/')[1]
        const recording = new File(chunks, 'meeting.' + ext, { type })
        if (recording.size > limit) {
          setFile(recording)
          setError('Запись превышает 100 МБ. Скачайте её и загрузите по частям.')
        } else if (interrupted) {
          if (recording.size) setFile(recording)
          failed(new Error('Запись прервалась. Проверьте микрофон.'), recording.size ? 'upload' : 'record')
        } else {
          void upload(recording)
        }
      }
      active.start(1000)
      const start = Date.now()
      setElapsed(0)
      timer.current = window.setInterval(() => setElapsed(Date.now() - start), 1000)
    } catch {
      stream?.getTracks().forEach(track => track.stop())
      if (signal.aborted) return
      setElapsed(undefined)
      failed(new Error('Микрофон недоступен. Проверьте разрешение на запись или загрузите файл.'), 'record')
    }
  }

  const { request, dialog } = useConfirmAction()
  // Upload can finish while the dialog is open. Cancel the latest server job.
  const currentJob = useRef(job)
  useLayoutEffect(() => { currentJob.current = job }, [job])

  function cancel() {
    if (elapsed === -1) return void discard()
    request(file ? {
      title: 'Отменить импорт?',
      description: 'Несохранённая аудиозапись и правки будут потеряны.',
      label: 'Отменить импорт',
      onConfirm: discard,
    } : {
      title: 'Прервать запись?',
      description: 'Записанное аудио будет удалено без сохранения.',
      label: 'Удалить запись',
      onConfirm: discard,
    })
  }

  async function discard() {
    const job = currentJob.current
    const signal = begin()
    stop()
    setElapsed(undefined)
    setPolling(false)
    setCancelling(true)
    try {
      if (job) await api.cancel(job.jobId, signal)
      if (signal.aborted) return
      setJob(undefined)
      setFile(undefined)
      setEdits({})
      setSpeakers({})
      setOffset(0)
      onResumeCleared?.()
      onJobChange?.()
    } catch (issue) { if (!signal.aborted) failed(issue, 'cancel') }
    finally { if (!signal.aborted) setCancelling(false) }
  }

  async function save() {
    if (job?.status !== 'done') return
    const signal = begin()
    const { segments } = job.result
    if (!meeting.title) return setError('Укажите название встречи.')
    if (!meeting.meetingDate) return setError('Укажите дату встречи.')
    try { new Intl.DateTimeFormat('ru', { timeZone: meeting.timeZone }) }
    catch { return setError('Укажите часовой пояс, например Europe/Moscow.') }
    const changes = segments.filter(s => Object.hasOwn(edits, s.id) && edits[s.id].trim() !== s.text.trim())
    if (changes.some(s => !edits[s.id].trim())) return setError('Заполните пустые реплики.')
    const speakerMap = Object.fromEntries(
      Object.entries(speakers).flatMap(([id, name]) => {
        const canonical = matchParticipant(name, meeting.participants)
        return canonical ? [[id, canonical]] : []
      }),
    )
    const textMap = Object.fromEntries(changes.map(s => [s.id, edits[s.id].trim()]))
    onSaving(true)
    try {
      const id = await api.save(job.jobId, { ...meeting, speakerMap, textMap }, signal)
      if (!signal.aborted) {
        release.current?.()
        onResumeCleared?.()
        onJobChange?.()
        onSaved(id)
      }
    } catch (issue) { if (!signal.aborted) failed(issue, 'save') }
    finally { if (!signal.aborted) onSaving(false) }
  }

  function repeat() {
    if (retry === 'record') void record()
    if (retry === 'upload' && file) void upload(file)
    if (retry === 'poll' && job) void poll(job.jobId)
    if (retry === 'cancel') void cancel()
    if (retry === 'save') void save()
  }

  const segments = job?.status === 'done' ? job.result.segments : []
  const options = [{ value: '', label: 'Не назначен' }, ...meeting.participants.map(value => ({ value, label: value }))]
  const stage = cancelling ? 'Отменяем обработку…'
    : elapsed === -1 ? 'Запрашиваем доступ к микрофону…'
    : job?.status === 'queued' ? 'В очереди'
    : job?.status === 'processing' ? 'Распознавание речи'
    : progress === 100 ? 'Ожидаем подтверждения загрузки…' : 'Загрузка аудио'
  const percent = cancelling || elapsed === -1 ? undefined
    : job?.status === 'processing' ? job.progress
    : !job && progress > 0 && progress < 100 ? progress : undefined
  const saveButton = (fromTop: boolean) => <Button type="button" className="ri-primary" onClick={() => {
    setSaveFromTop(fromTop)
    void save()
  }}>Сохранить встречу</Button>
  const showErrorAbove = saveFromTop && retry !== 'cancel'
  const retryButton = retry && <Button variant="secondary" type="button" onClick={repeat}>Повторить</Button>
  const cancelButton = <Button variant="secondary" type="button" disabled={cancelling} onClick={() => void cancel()}>Отменить</Button>
  return <div className="ri-stack">
    {dialog}
    {!file && !job && elapsed === undefined && <>
      <p>Выберите файл или запишите встречу. Распознавание начнётся автоматически.</p>
      <FileDropzone label="Аудиофайл" accept=".wav,.mp3,.m4a,.ogg,.webm,.flac" maxSize={limit}
        hint="WAV, MP3, M4A, OGG, WEBM или FLAC · до 100 МБ и 3 часов"
        onFiles={([selected]) => void upload(selected)}
        onReject={([issue]) => { begin(); setError(issue.message) }} />
      <Button variant="secondary" type="button" onClick={() => void record()}>Записать с микрофона</Button>
    </>}
    {elapsed !== undefined && elapsed >= 0 && <div className="ri-actions">
      <span role="timer">{timecode(elapsed)}</span>
      <Button variant="secondary" type="button" onClick={stop}>Остановить</Button>
    </div>}
    {file && <div className="ri-actions">
      <Button variant="secondary" type="button" onClick={() => download(file)}>Скачать запись</Button>
    </div>}
    {(file || job) && !segments.length && <span className="ri-file-name">{file?.name ?? job?.fileName ?? 'Аудиозапись'}</span>}
    {!error && (cancelling || elapsed === -1 || ((file || job) && !segments.length)) && (
      <div role="status">
        <ProgressBar label={stage} value={percent} height={14} tone="pine" />
      </div>
    )}
    {!!segments.length && !cancelling && <div className="ri-ready">
      <div role="status">
        <strong>Расшифровка готова</strong>
        <span className="ri-ready-name">{file?.name ?? job?.fileName ?? ''}</span>
      </div>
      <div className="ri-actions">
        <Button type="button" variant="secondary" onClick={() => {
          firstLine.current?.focus({ preventScroll: true })
          firstLine.current?.scrollIntoView({ block: 'center' })
        }}>Проверить реплики</Button>
        {saveButton(true)}
      </div>
    </div>}
    {!!segments.length && showErrorAbove && error && <p role="alert">{error}</p>}
    {!!segments.length && showErrorAbove && retryButton}
    {active && !segments.length && <div className="ri-actions">{cancelButton}</div>}
    {!segments.length && <p className="ri-muted">Проверьте расшифровку и сохраните встречу. Затем в карточке встречи подготовьте черновик протокола.</p>}
    {!segments.length && error && <p role="alert">{error}</p>}
    {!segments.length && retryButton}
    {children}
    {!!segments.length && <>
      {!meeting.participants.length && <p className="ri-muted">Добавьте участников выше, чтобы назначить говорящих.</p>}
      <ol className="ri-segments" start={offset + 1}>
        {segments.slice(offset, offset + 25).map(({ id, text, startMs, endMs }, i) => <li key={id}>
          <div className="ri-line-heading">
            <strong>Реплика {offset + i + 1}</strong>
            <small>{timecode(startMs)}–{timecode(endMs)}</small>
          </div>
          <Select label={<><span>Говорящий</span><span className="ri-sr-only"> {offset + i + 1}</span></>} options={options}
            value={matchParticipant(speakers[id], meeting.participants) ?? ''}
            onChange={name => setSpeakers(prev => ({ ...prev, [id]: name }))} />
          <TextArea ref={i === 0 ? firstLine : undefined} minRows={2} hideLabel maxLength={20000} label={'Текст реплики ' + (offset + i + 1)}
            value={Object.hasOwn(edits, id) ? edits[id] : text}
            onChange={e => setEdits({ ...edits, [id]: e.currentTarget.value })} />
        </li>)}
      </ol>
      {segments.length > 25 && <nav className="ri-actions">
        <Button variant="secondary" type="button" disabled={!offset} onClick={() => setOffset(offset - 25)}>Предыдущие 25</Button>
        <Button variant="secondary" type="button" disabled={offset + 25 >= segments.length} onClick={() => setOffset(offset + 25)}>Следующие 25</Button>
      </nav>}
    </>}
    {!!segments.length && !showErrorAbove && error && <p role="alert">{error}</p>}
    {!!segments.length && !cancelling && <div className="ri-actions">
      {!showErrorAbove && retryButton}
      {saveButton(false)}
      {cancelButton}
    </div>}
  </div>
}
