import { useEffect, useRef, useState } from 'react'
import { FileDropzone, Select } from '@replica/ui'
import * as api from './audioApi'

const limit = 100 * 1024 * 1024
export function timecode(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .slice(seconds >= 3600 ? 0 : 1).map(n => String(n).padStart(2, '0')).join(':')
}

type Props = {
  meeting: api.MeetingFields
  onSaved: (id: string) => void
  onActive: (active: boolean) => void
  onSaving: (busy: boolean) => void
}

export function AudioImport({ meeting, onSaved, onSaving, onActive }: Props) {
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
  const operation = useRef<AbortController>()
  const recorder = useRef<MediaRecorder>()
  const timer = useRef<number>()

  const active = !!file || elapsed !== undefined
  useEffect(() => { onActive(active) }, [active, onActive])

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
    if (next.status === 'failed') failed(new Error('Не удалось распознать речь. Проверьте запись.'), 'upload')
  }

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
      active.ondataavailable = ({ data }) => {
        chunks.push(data)
        size += data.size
        if (size > limit && !signal.aborted) stop()
      }
      active.onerror = () => {
        if (signal.aborted) return
        begin()
        stop()
        setElapsed(undefined)
        failed(new Error('Запись прервалась. Проверьте микрофон.'), 'record')
      }
      active.onstop = () => {
        if (signal.aborted) return
        stop()
        setElapsed(undefined)
        const ext = type === 'audio/mp4' ? 'm4a' : type.split('/')[1]
        void upload(new File(chunks, 'meeting.' + ext, { type }))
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

  async function cancel() {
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
    const speakerMap = Object.fromEntries(Object.entries(speakers).filter(([, name]) => meeting.participants.includes(name)))
    const textMap = Object.fromEntries(changes.map(s => [s.id, edits[s.id].trim()]))
    onSaving(true)
    try {
      const id = await api.save(job.jobId, { ...meeting, speakerMap, textMap }, signal)
      if (!signal.aborted) onSaved(id)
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
  return <div className="ri-stack" style={{ minHeight: 180 }}>
    {!file && elapsed === undefined && <>
      <FileDropzone label="Аудиофайл" accept=".wav,.mp3,.m4a,.ogg,.webm,.flac" maxSize={limit}
        hint="WAV, MP3, M4A, OGG, WEBM или FLAC · до 100 МБ и 3 часов"
        onFiles={([selected]) => void upload(selected)}
        onReject={([issue]) => { begin(); setError(issue.message) }} />
      <button type="button" onClick={() => void record()}>Записать с микрофона</button>
    </>}
    {elapsed === -1 && <p role="status">Запрашиваем доступ к микрофону…</p>}
    {elapsed !== undefined && elapsed >= 0 && <div className="ri-actions">
      <span role="timer">{timecode(elapsed)}</span>
      <button type="button" onClick={stop}>Остановить</button>
    </div>}
    {file && <span className="ri-file-name">{file.name}</span>}
    {file && !error && !cancelling && <>
      <p role="status">{!job ? 'Загрузка ' + progress + '%' : job.status === 'queued' ? 'В очереди'
        : job.status === 'done' ? 'Готово' : 'Распознавание ' + job.progress + '%'}</p>
      {!segments.length && <progress aria-label="Обработка аудио" max={100} value={job?.progress ?? progress} style={{ width: '100%' }} />}
    </>}
    {!!segments.length && <>
      {!meeting.participants.length && <p className="ri-muted">Добавьте участников выше, чтобы назначить говорящих.</p>}
      <ol className="ri-segments" start={offset + 1}>
        {segments.slice(offset, offset + 25).map(({ id, text, startMs, endMs }, i) => <li key={id}>
          <small>{timecode(startMs)}–{timecode(endMs)}</small>
          <Select aria-label={'Говорящий ' + (offset + i + 1)} options={options}
            value={meeting.participants.includes(speakers[id]) ? speakers[id] : ''}
            onChange={name => setSpeakers(prev => ({ ...prev, [id]: name }))} />
          <textarea rows={2} style={{ minHeight: 76, marginTop: 8 }} maxLength={20000} aria-label={'Текст реплики ' + (offset + i + 1)}
            value={Object.hasOwn(edits, id) ? edits[id] : text}
            onChange={e => setEdits({ ...edits, [id]: e.currentTarget.value })} />
        </li>)}
      </ol>
      {segments.length > 25 && <nav className="ri-actions">
        <button type="button" disabled={!offset} onClick={() => setOffset(offset - 25)}>Предыдущие 25</button>
        <button type="button" disabled={offset + 25 >= segments.length} onClick={() => setOffset(offset + 25)}>Следующие 25</button>
      </nav>}
    </>}
    {error && <p role="alert">{error}</p>}
    <div className="ri-actions">
      {retry && <button type="button" onClick={repeat}>Повторить</button>}
      {!!segments.length && !cancelling && <button type="button" className="ri-primary" onClick={() => void save()}>Сохранить встречу</button>}
      {active && <button type="button" disabled={cancelling} onClick={() => void cancel()}>Отменить</button>}
    </div>
  </div>
}
