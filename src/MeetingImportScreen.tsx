/// <reference types="vite/client" />

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { getMeeting, getSegment, listMeetings, saveMeeting, type SavedMeeting } from './meetingStorage'
import { parseText, readTranscriptFile, type ParsedTranscript } from './transcriptImport'
import styles from './meetingImport.css?inline'

type ImportRoute = { meetingId?: string; segmentId?: string }
type Field = 'title' | 'meetingDate' | 'timeZone' | 'transcript'
type Errors = Partial<Record<Field, string>>

const meetingHref = (id: string) => `/meetings/${encodeURIComponent(id)}`
const segmentHref = (id: string, segmentId: string) =>
  `/sources/${encodeURIComponent(id)}/segments/${encodeURIComponent(segmentId)}`

function message(error: unknown) {
  return error instanceof DOMException && error.name === 'QuotaExceededError'
    ? 'В хранилище браузера закончилось место. Введённые данные можно скопировать из формы.'
    : error instanceof Error ? error.message : 'Операцию завершить не удалось.'
}

function participantNames(input: string) {
  return [...new Set(input.split(/[,\n]+/).map((name) => name.trim()).filter(Boolean))]
}

function today() {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Moscow',
    year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const part = (type: 'year' | 'month' | 'day') => parts.find((value) => value.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

function MeetingList({ meetings }: { meetings: SavedMeeting[] | null }) {
  if (!meetings) return <p role="status">Загрузка встреч…</p>
  if (!meetings.length) return <p>Пока нет сохранённых встреч.</p>
  return <ul className="ri-list">{meetings.map((meeting) => (
    <li key={meeting.id}><a href={meetingHref(meeting.id)}>{meeting.title}</a>
      <span>{meeting.meetingDate} · {meeting.transcript.segments.length} репл.</span></li>
  ))}</ul>
}

function SegmentPreview({ transcript, meetingId }: { transcript: ParsedTranscript; meetingId?: string }) {
  const [offset, setOffset] = useState(0)
  const count = transcript.segments.length
  return <>
    <p>Реплики {offset + 1}–{Math.min(count, offset + 50)} из {count}.</p>
    <ol className="ri-segments" start={offset + 1}>{transcript.segments.slice(offset, offset + 50).map((segment) => (
      <li key={segment.id}>
        {segment.startMs !== null && <small>{segment.startMs / 1000}–{(segment.endMs ?? segment.startMs) / 1000} с</small>}
        <p>{segment.rawText}</p>
        {meetingId && <a href={segmentHref(meetingId, segment.id)}>Открыть реплику {segment.ordinal + 1}</a>}
      </li>
    ))}</ol>
    {meetingId && count > 50 && <nav className="ri-actions" aria-label="Страницы расшифровки">
      <button type="button" disabled={offset === 0} onClick={() => setOffset(offset - 50)}>Предыдущие 50</button>
      <button type="button" disabled={offset + 50 >= count} onClick={() => setOffset(offset + 50)}>Следующие 50</button>
    </nav>}
  </>
}

async function openProtocol(meeting: SavedMeeting, mode: 'manual' | 'live') {
  const transcript = meeting.transcript.segments.map((segment) => segment.rawText).join('\n')
  const lines = transcript.split(/\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/u).map((line) => line.trim()).filter(Boolean)
  if (lines.length > 500 || lines.some((line) => Array.from(line).length > 3_000)
    || Array.from(transcript).length > 60_000) {
    throw new Error('Для черновика протокола нужно не более 500 реплик, 3000 символов в реплике и 60 000 символов всего.')
  }
  if (meeting.participants.length > 100 || meeting.participants.some((name) => Array.from(name).length > 150)) {
    throw new Error('Протокол принимает до 100 участников с именами длиной до 150 символов.')
  }
  const session = await fetch('/api/session', { credentials: 'same-origin', cache: 'no-store' })
  if (!session.ok) throw new Error('Не удалось открыть сессию протокола.')
  const response = await fetch('/api/runs', {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requestId: `import:${meeting.sourceRevisionId}:${mode}`, mode, transcript,
      meetingTitle: meeting.title, meetingDate: meeting.meetingDate,
      timeZone: meeting.timeZone, participants: meeting.participants,
    }),
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok || !body || typeof body !== 'object' || !('runId' in body) || typeof body.runId !== 'string') {
    const detail = body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
      ? body.detail : 'Не удалось создать протокол. Проверьте подключение к API.'
    throw new Error(detail)
  }
  const protocolUrl = new URL(import.meta.env.VITE_PROTOCOL_URL || '/', location.origin)
  protocolUrl.searchParams.set('runId', body.runId)
  return protocolUrl.href
}

function SavedMeetingView({ meeting: initial }: { meeting: SavedMeeting }) {
  const [meeting, setMeeting] = useState(initial)
  const [participantInput, setParticipantInput] = useState(initial.participants.join(', '))
  const [mode, setMode] = useState<'manual' | 'live'>('manual')
  const [protocol, setProtocol] = useState<string>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function send() {
    if (busy) return
    setBusy(true)
    setError('')
    setProtocol(undefined)
    try { setProtocol(await openProtocol(meeting, mode)) }
    catch (error) { setError(message(error)) }
    finally { setBusy(false) }
  }
  async function saveParticipants(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const participants = participantNames(participantInput)
    if (!participants.length) { setError('Укажите хотя бы одного участника.'); return }
    setBusy(true)
    setError('')
    setProtocol(undefined)
    try {
      const { title, meetingDate, timeZone, transcript: previous, id } = meeting
      const transcript = previous.sourceKind === 'glossa-json' ? previous : {
        ...parseText(previous.original, { participants }), sourceKind: previous.sourceKind,
      }
      const input = { title, meetingDate, timeZone, participants, transcript }
      setMeeting(await saveMeeting(input, crypto.randomUUID(), id))
    } catch (issue) { setError(message(issue)) }
    finally { setBusy(false) }
  }
  return <>
    <p><a href="/meetings">Все встречи</a></p>
    <h1>{meeting.title}</h1>
    <p>{meeting.meetingDate} · {meeting.timeZone} · Редакция {meeting.revision}</p>
    <section className="ri-card" aria-label="Протокол">
      <h2>Протокол встречи</h2>
      {meeting.participants.length > 0 ? <>
        <label>Способ разбора <select disabled={busy} value={mode} onChange={(event) => {
          setMode(event.currentTarget.value === 'live' ? 'live' : 'manual'); setProtocol(undefined)
        }}><option value="manual">Ручной</option><option value="live">GigaChat</option></select></label>
        <button type="button" disabled={busy} onClick={send}>Подготовить черновик протокола</button>
      </> : <form onSubmit={saveParticipants}>
        <p>Добавьте участников, чтобы подготовить протокол.</p>
        <label>Участники для протокола <input required disabled={busy} value={participantInput} onChange={(event) => setParticipantInput(event.currentTarget.value)} /></label>
        <button type="submit" disabled={busy}>Сохранить участников</button>
      </form>}
      {busy && <p role="status">Подготавливаем протокол…</p>}
      {error && <p role="alert">{error}</p>}
      {protocol && <p><a href={protocol}>Открыть протокол</a></p>}
    </section>
    <section className="ri-card"><h2>Расшифровка</h2><SegmentPreview key={meeting.sourceRevisionId} transcript={meeting.transcript} meetingId={meeting.id} /></section>
  </>
}

function MeetingForm({ onSaved }: { onSaved: (meeting: SavedMeeting) => void }) {
  const [title, setTitle] = useState('')
  const [meetingDate, setMeetingDate] = useState(today)
  const [timeZone, setTimeZone] = useState('Europe/Moscow')
  const [participants, setParticipants] = useState('')
  const [text, setText] = useState('')
  const [file, setFile] = useState<File>()
  const [source, setSource] = useState<'text' | 'file'>('text')
  const [preview, setPreview] = useState<ParsedTranscript>()
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const request = useRef<{ body: string; id: string }>()

  function update(field: Field) {
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setError('')
    setPreview(undefined)
  }

  async function prepare(save: boolean) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const problems: Errors = {}
      if (save && !title.trim()) problems.title = 'Укажите название встречи.'
      if (save && !/^\d{4}-\d{2}-\d{2}$/.test(meetingDate)) problems.meetingDate = 'Укажите дату встречи.'
      try { new Intl.DateTimeFormat('ru', { timeZone: timeZone.trim() }).format() }
      catch { problems.timeZone = 'Укажите часовой пояс IANA, например Europe/Moscow.' }
      const people = participantNames(participants)
      let transcript: ParsedTranscript | undefined
      try {
        if (source === 'file' && !file) throw new Error('Выберите файл TXT или JSON Glossa.')
        transcript = source === 'file' && file
          ? await readTranscriptFile(file, { participants: people })
          : parseText(text, { participants: people })
      } catch (issue) { problems.transcript = message(issue) }
      setErrors(problems)
      setPreview(transcript)
      if (!save || !transcript || Object.keys(problems).length) return
      const input = { title: title.trim(), meetingDate, timeZone: timeZone.trim(), participants: people, transcript }
      const body = JSON.stringify([input.title, meetingDate, input.timeZone, people, transcript.sourceKind, transcript.original])
      if (request.current?.body !== body) request.current = { body, id: crypto.randomUUID() }
      const meeting = await saveMeeting(input, request.current.id)
      onSaved(meeting)
    } catch (issue) { setError(message(issue)) }
    finally { lock.current = false; setBusy(false) }
  }

  function submit(event: FormEvent) { event.preventDefault(); void prepare(true) }
  const fieldError = (field: Field) => errors[field] && <span id={`ri-error-${field}`} role="alert">{errors[field]}</span>
  const errorAttr = (field: Field) => ({ 'aria-invalid': Boolean(errors[field]), 'aria-describedby': errors[field] ? `ri-error-${field}` : undefined })

  return <>
    <form className="ri-card" noValidate onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>Новая встреча</legend>
        <label>Название <input maxLength={200} required value={title} {...errorAttr('title')} onChange={(e) => { setTitle(e.currentTarget.value); update('title') }} />{fieldError('title')}</label>
        <label>Дата встречи <input type="date" required value={meetingDate} {...errorAttr('meetingDate')} onChange={(e) => { setMeetingDate(e.currentTarget.value); update('meetingDate') }} />{fieldError('meetingDate')}</label>
        <label>Часовой пояс <input required value={timeZone} {...errorAttr('timeZone')} onChange={(e) => { setTimeZone(e.currentTarget.value); update('timeZone') }} />{fieldError('timeZone')}</label>
        <label>Участники для протокола <input value={participants} placeholder="Анна, Олег" onChange={(e) => { setParticipants(e.currentTarget.value); update('transcript') }} /></label>
        <label>Ввод расшифровки <select value={source} onChange={(e) => { setSource(e.currentTarget.value === 'file' ? 'file' : 'text'); update('transcript') }}>
          <option value="text">Вставить текст</option><option value="file">Загрузить TXT или JSON Glossa</option>
        </select></label>
        {source === 'text' ? <label>Расшифровка <textarea rows={7} value={text} {...errorAttr('transcript')} onChange={(e) => { setText(e.currentTarget.value); update('transcript') }} /></label>
          : <label>Файл расшифровки <input type="file" accept=".txt,.json,text/plain,application/json" {...errorAttr('transcript')} onChange={(e) => { setFile(e.currentTarget.files?.[0]); update('transcript') }} />{file && <span>{file.name}</span>}</label>}
        {fieldError('transcript')}
        <div className="ri-actions"><button type="button" onClick={() => void prepare(false)}>Предпросмотр</button><button type="submit">Сохранить встречу</button></div>
      </fieldset>
      {busy && <p role="status">Обрабатываем расшифровку…</p>}
      {error && <p role="alert">{error}</p>}
    </form>
    {preview && <section className="ri-card"><h2>Предпросмотр расшифровки</h2><SegmentPreview transcript={preview} /></section>}
  </>
}

function MeetingIndex() {
  const [meetings, setMeetings] = useState<SavedMeeting[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let stale = false
    listMeetings().then((items) => { if (!stale) setMeetings(items) })
      .catch((issue) => { if (!stale) setError(message(issue)) })
    return () => { stale = true }
  }, [])
  return <>
    <h1>Встречи</h1>
    <MeetingForm onSaved={(meeting) => location.assign(meetingHref(meeting.id))} />
    <section className="ri-card"><h2>Сохранённые встречи</h2>{error ? <p role="alert">{error}</p> : <MeetingList meetings={meetings} />}</section>
  </>
}

function SavedRoute({ meetingId, segmentId }: { meetingId: string; segmentId?: string }) {
  const [saved, setSaved] = useState<SavedMeeting>()
  const [segment, setSegment] = useState<Awaited<ReturnType<typeof getSegment>>>()
  const [error, setError] = useState('')
  useEffect(() => {
    let stale = false
    async function load() {
      try {
        const source = segmentId ? await getSegment(meetingId, segmentId) : undefined
        if (segmentId && !source) throw new Error('Реплика не найдена в этом браузере.')
        const meeting = await getMeeting(meetingId, source?.sourceRevisionId)
        if (!meeting) throw new Error('Встреча не найдена в этом браузере.')
        if (!stale) { setSaved(meeting); setSegment(source) }
      } catch (issue) { if (!stale) setError(message(issue)) }
    }
    void load()
    return () => { stale = true }
  }, [meetingId, segmentId])

  if (error) return <><a href="/meetings">Все встречи</a><p role="alert">{error}</p></>
  if (!saved) return <p role="status">Загрузка встречи…</p>
  if (!segment) return <SavedMeetingView meeting={saved} />
  const segments = saved.transcript.segments
  const position = segments.findIndex((item) => item.id === segment.id)
  const before = segments[position - 1]
  const after = segments[position + 1]
  return <>
    <a href={meetingHref(saved.id)}>К встрече</a>
    <h1>Исходная реплика</h1>
    <section className="ri-card">
      <h2>{saved.title}</h2>
      {segment.startMs !== null && <p>{segment.startMs / 1000}–{(segment.endMs ?? segment.startMs) / 1000} с</p>}
      {before && <p>Перед репликой: {before.rawText}</p>}
      <blockquote>{segment.rawText}</blockquote>
      {after && <p>После реплики: {after.rawText}</p>}
    </section>
  </>
}

export default function MeetingImportScreen({ meetingId, segmentId }: ImportRoute) {
  return <main className="replica-import"><style>{styles}</style>
    {meetingId ? <SavedRoute key={JSON.stringify([meetingId, segmentId])} meetingId={meetingId} segmentId={segmentId} /> : <MeetingIndex />}
  </main>
}
