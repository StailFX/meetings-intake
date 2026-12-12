/// <reference types="vite/client" />

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import type { SavedMeeting } from './meetingStorage'
import { sharedMeetings, localMeetings, protocolHref, type MeetingAccess, type MeetingSummary } from './meetingApi'
import { parseText, readTranscriptFile, type ParsedTranscript } from './transcriptImport'
import styles from './meetingImport.css?inline'
import { sandbox, SERVER_WORKSPACE, routeHref } from './releaseRuntime'

type ImportRoute = { meetingId?: string; segmentId?: string; shared?: boolean; embedded?: boolean; navigate?: (path: string) => void }
type Field = 'title' | 'meetingDate' | 'timeZone' | 'transcript'
type Errors = Partial<Record<Field, string>>

const meetingHref = (id: string) => routeHref(`/meetings/${encodeURIComponent(id)}`)
const segmentHref = (id: string, segmentId: string) =>
  routeHref(`/sources/${encodeURIComponent(id)}/segments/${encodeURIComponent(segmentId)}`)

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

function formatMeetingDate(value?: string | null) {
  if (!value) return 'Дата не указана'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return value
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return value
  return `${day} ${RU_MONTHS[month - 1]} ${year}`
}

function pluralizeRu(count: number, one: string, few: string, many: string) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} ${many}`
  if (mod10 === 1) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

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

function spaClick(path: string, navigate?: (path: string) => void) {
  if (!navigate) return undefined
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(path)
  }
}

function MeetingList({ meetings, navigate }: { meetings: MeetingSummary[] | null; navigate?: (path: string) => void }) {
  if (!meetings) {
    return (
      <div role="status" className="ri-skeleton-list" aria-busy="true">
        <div className="ri-skeleton ri-skel-row" />
        <div className="ri-skeleton ri-skel-row" />
        <div className="ri-skeleton ri-skel-row" />
        <span className="ri-muted">Загрузка встреч…</span>
      </div>
    )
  }
  if (!meetings.length) return <p className="ri-muted">Пока нет сохранённых встреч.</p>
  return <ul className="ri-list">{meetings.map((meeting) => {
    const path = `/meetings/${encodeURIComponent(meeting.id)}`
    return (
      <li key={meeting.id}>
        <div className="ri-list-body">
          <a href={meetingHref(meeting.id)} onClick={spaClick(path, navigate)}>{meeting.title}</a>
          <div className="ri-list-meta">
            <span className="ri-date-pill">{formatMeetingDate(meeting.meetingDate)}</span>
            <span className="ri-seg-pill">{pluralizeRu(meeting.segmentCount, 'реплика', 'реплики', 'реплик')}</span>
          </div>
        </div>
        <span className="ri-list-arrow" aria-hidden="true">→</span>
      </li>
    )
  })}</ul>
}

function SegmentPreview({ transcript, meetingId, navigate }: { transcript: ParsedTranscript; meetingId?: string; navigate?: (path: string) => void }) {
  const [offset, setOffset] = useState(0)
  const count = transcript.segments.length
  return <>
    <p className="ri-muted">Реплики {offset + 1}–{Math.min(count, offset + 50)} из {count}.</p>
    <ol className="ri-segments" start={offset + 1}>{transcript.segments.slice(offset, offset + 50).map((segment) => {
      const segPath = meetingId ? `/sources/${encodeURIComponent(meetingId)}/segments/${encodeURIComponent(segment.id)}` : ''
      return (
        <li key={segment.id}>
          {segment.startMs !== null && <small>{segment.startMs / 1000}–{(segment.endMs ?? segment.startMs) / 1000} с</small>}
          <p>{segment.rawText}</p>
          {meetingId && <a href={segmentHref(meetingId, segment.id)} onClick={spaClick(segPath, navigate)}>Открыть реплику {segment.ordinal + 1}</a>}
        </li>
      )
    })}</ol>
    {meetingId && count > 50 && <nav className="ri-actions" aria-label="Страницы расшифровки">
      <button type="button" disabled={offset === 0} onClick={() => setOffset(offset - 50)}>Предыдущие 50</button>
      <button type="button" disabled={offset + 50 >= count} onClick={() => setOffset(offset + 50)}>Следующие 50</button>
    </nav>}
  </>
}

function SavedMeetingView({ meeting: initial, access, navigate }: { meeting: SavedMeeting; access: MeetingAccess; navigate?: (path: string) => void }) {
  const [editing, setEditing] = useState(false)
  const rosterRequest = useRef<{ input: string; id: string }>()
  const [meeting, setMeeting] = useState(initial)
  const [participantInput, setParticipantInput] = useState(initial.participants.join(', '))
  const [mode, setMode] = useState<'manual' | 'live'>('manual')
  const [protocol, setProtocol] = useState<string>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function send() {
    if (sandbox) { setError('Автоматический разбор доступен в общем пространстве команды.'); return }
    if (busy) return
    setBusy(true)
    setError('')
    setProtocol(undefined)
    try { setProtocol(await protocolHref(meeting, mode, access === sharedMeetings, import.meta.env.VITE_PROTOCOL_URL)) }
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
      const key = JSON.stringify([meeting.revision, participants])
      if (rosterRequest.current?.input !== key) rosterRequest.current = { input: key, id: crypto.randomUUID() }
      setMeeting(await access.save(input, rosterRequest.current.id, id, meeting.revision))
    } catch (issue) { setError(message(issue)) }
    finally { setBusy(false) }
  }
  if (editing) return <>
    <header className="ri-pagehead">
      <p className="ri-eyebrow">Реплика / Импорт</p>
      <h1>Новая редакция расшифровки</h1>
      <p className="ri-muted">Прежние ссылки на реплики сохранятся.</p>
    </header>
    <MeetingForm access={access} previous={meeting} onCancel={() => setEditing(false)} onSaved={(saved) => {
      setMeeting(saved); setParticipantInput(saved.participants.join(', ')); setProtocol(undefined); setError(''); setEditing(false)
    }} />
  </>
  return <>
    <p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p>
    <header className="ri-pagehead">
      <h1>{meeting.title}</h1>
      <p className="ri-muted">
        {formatMeetingDate(meeting.meetingDate)} · {meeting.timeZone}
        {meeting.revision > 1 ? ` · Редакция ${meeting.revision}` : ''}
      </p>
    </header>
    <section className="ri-card" aria-label="Протокол">
      <h2>Протокол встречи</h2>
      {sandbox ? <p><a href={SERVER_WORKSPACE + '/meetings'} target="_blank" rel="noreferrer">Перейти в общее пространство</a></p> : meeting.participants.length > 0 ? <div className="ri-protocol-controls">
        <label>Способ разбора <select disabled={busy} value={mode} onChange={(event) => {
          setMode(event.currentTarget.value === 'live' ? 'live' : 'manual'); setProtocol(undefined)
        }}><option value="live">Авторазбор</option><option value="manual">По репликам</option></select></label>
        <button type="button" className="ri-primary" disabled={busy} onClick={send}>Подготовить черновик протокола</button>
      </div> : <form className="ri-stack" onSubmit={saveParticipants}>
        <p className="ri-muted">Добавьте участников, чтобы подготовить протокол.</p>
        <label>Участники для протокола <input required disabled={busy} value={participantInput} onChange={(event) => setParticipantInput(event.currentTarget.value)} /></label>
        <div className="ri-actions"><button type="submit" disabled={busy}>Сохранить участников</button></div>
      </form>}
      {busy && <p role="status">Подготавливаем протокол…</p>}
      {error && <p role="alert">{error}</p>}
      {protocol && (
        <p className="ri-protocol-link">
          <a
            href={protocol.startsWith('/') ? routeHref(protocol) : protocol}
            onClick={
              navigate && protocol.startsWith('/')
                ? spaClick(protocol, navigate)
                : undefined
            }
          >
            Открыть протокол
          </a>
        </p>
      )}
    </section>
    <section className="ri-card">
      <div className="ri-card-head">
        <h2>Расшифровка</h2>
        <button type="button" disabled={busy} onClick={() => setEditing(true)}>Новая редакция расшифровки</button>
      </div>
      <SegmentPreview key={meeting.sourceRevisionId} transcript={meeting.transcript} meetingId={meeting.id} navigate={navigate} />
    </section>
  </>
}

function MeetingForm({ onSaved, access, previous, onCancel }: {
  onSaved: (meeting: SavedMeeting) => void; access: MeetingAccess; previous?: SavedMeeting; onCancel?: () => void
}) {
  const [title, setTitle] = useState(previous?.title ?? '')
  const [meetingDate, setMeetingDate] = useState(() => previous?.meetingDate ?? today())
  const [timeZone, setTimeZone] = useState(previous?.timeZone ?? 'Europe/Moscow')
  const [participants, setParticipants] = useState(previous?.participants.join(', ') ?? '')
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
      catch { problems.timeZone = 'Укажите часовой пояс, например Europe/Moscow.' }
      const people = participantNames(participants)
      let transcript: ParsedTranscript | undefined
      try {
        if (source === 'file' && !file) throw new Error('Выберите файл расшифровки (TXT или JSON).')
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
      const meeting = await access.save(input, request.current.id, previous?.id, previous?.revision)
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
        <legend>{previous ? 'Обновление встречи' : 'Новая встреча'}</legend>
        <label>Название <input maxLength={200} required placeholder="Например, Еженедельная планёрка" value={title} {...errorAttr('title')} onChange={(e) => { setTitle(e.currentTarget.value); update('title') }} />{fieldError('title')}</label>
        <div className="ri-grid-2">
          <label>Дата встречи <input type="date" required value={meetingDate} {...errorAttr('meetingDate')} onChange={(e) => { setMeetingDate(e.currentTarget.value); update('meetingDate') }} />{fieldError('meetingDate')}</label>
          <label>Часовой пояс <input required value={timeZone} {...errorAttr('timeZone')} onChange={(e) => { setTimeZone(e.currentTarget.value); update('timeZone') }} />{fieldError('timeZone')}</label>
        </div>
        <label>Участники для протокола <input value={participants} placeholder="Анна, Олег" onChange={(e) => { setParticipants(e.currentTarget.value); update('transcript') }} /></label>
        <label>Ввод расшифровки <select value={source} onChange={(e) => { setSource(e.currentTarget.value === 'file' ? 'file' : 'text'); update('transcript') }}>
          <option value="text">Вставить текст</option><option value="file">Загрузить файл (TXT или JSON)</option>
        </select></label>
        {source === 'text' ? <label>Расшифровка <textarea rows={7} placeholder={'Анна: Смету отправим к пятнице.\nОлег: Договор проверю завтра.'} value={text} {...errorAttr('transcript')} onChange={(e) => { setText(e.currentTarget.value); update('transcript') }} /></label>
          : <div className="ri-dropzone">
            <label htmlFor="ri-file-input">Файл расшифровки</label>
            <p className="ri-dropzone-hint">Поддерживаются текстовые расшифровки TXT и JSON</p>
            <input id="ri-file-input" type="file" accept=".txt,.json,text/plain,application/json" {...errorAttr('transcript')} onChange={(e) => { setFile(e.currentTarget.files?.[0]); update('transcript') }} />
            {file && <span className="ri-file-name">{file.name}</span>}
          </div>}
        {fieldError('transcript')}
        <div className="ri-actions ri-form-footer"><button type="button" onClick={() => void prepare(false)}>Предпросмотр</button><button type="submit">{previous ? 'Сохранить редакцию' : 'Сохранить встречу'}</button>
          {onCancel && <button type="button" onClick={onCancel}>Отмена</button>}</div>
      </fieldset>
      {busy && <p role="status">Обрабатываем расшифровку…</p>}
      {error && <p role="alert">{error}</p>}
    </form>
    {preview && <section className="ri-card"><h2>Предпросмотр расшифровки</h2><SegmentPreview transcript={preview} /></section>}
  </>
}

function MeetingIndex({ access, navigate }: { access: MeetingAccess; navigate?: (path: string) => void }) {
  const [meetings, setMeetings] = useState<MeetingSummary[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let stale = false
    access.list().then((items) => { if (!stale) setMeetings(items) })
      .catch((issue) => { if (!stale) setError(message(issue)) })
    return () => { stale = true }
  }, [access])
  return <>
    <header className="ri-pagehead">
      <p className="ri-eyebrow">Реплика / Встречи</p>
      <h1>Встречи</h1>
      <p className="ri-muted">Загрузите расшифровку текстом или файлом и перейдите к разбору протокола.</p>
    </header>
    <div className="ri-workspace-grid">
      <div className="ri-form-col">
        <MeetingForm access={access} onSaved={(meeting) => navigate ? navigate(`/meetings/${encodeURIComponent(meeting.id)}`) : location.assign(meetingHref(meeting.id))} />
      </div>
      <aside className="ri-list-col" aria-label="Сохранённые встречи">
        <section className="ri-card ri-saved-card">
          <div className="ri-card-head">
            <h2>Сохранённые встречи</h2>
            {meetings && meetings.length > 0 && <span className="ri-count">{meetings.length}</span>}
          </div>
          {error ? <p role="alert">{error}</p> : <MeetingList meetings={meetings} navigate={navigate} />}
        </section>
      </aside>
    </div>
  </>
}

function SavedRoute({ meetingId, segmentId, access, navigate }: { meetingId: string; segmentId?: string; access: MeetingAccess; navigate?: (path: string) => void }) {
  const [saved, setSaved] = useState<SavedMeeting>()
  const [error, setError] = useState('')
  useEffect(() => {
    let stale = false
    async function load() {
      try {
        const revision = segmentId?.split(':')[0]
        const meeting = await access.get(meetingId, revision)
        if (!meeting) throw new Error('Встреча не найдена.')
        if (segmentId && !meeting.transcript.segments.some((s) => s.id === segmentId)) throw new Error('Реплика не найдена.')
        if (!stale) setSaved(meeting)
      } catch (issue) { if (!stale) setError(message(issue)) }
    }
    void load()
    return () => { stale = true }
  }, [meetingId, segmentId, access])

  if (error) return <><p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p><p role="alert">{error}</p></>
  if (!saved) {
    return (
      <div role="status" className="ri-card ri-skeleton-stack" aria-busy="true">
        <div className="ri-skeleton ri-skel-title" />
        <div className="ri-skeleton ri-skel-sub" />
        <div className="ri-skeleton ri-skel-row" />
        <div className="ri-skeleton ri-skel-row" />
        <span className="ri-muted">Загрузка встречи…</span>
      </div>
    )
  }
  if (!segmentId) return <SavedMeetingView meeting={saved} access={access} navigate={navigate} />
  const segments = saved.transcript.segments
  const segment = segments.find((s) => s.id === segmentId)
  if (!segment) return <p role="alert">Реплика не найдена.</p>
  const position = segments.findIndex((item) => item.id === segment.id)
  const before = segments[position - 1]
  const after = segments[position + 1]
  const savedMeetingPath = `/meetings/${encodeURIComponent(saved.id)}`
  return <>
    <p className="ri-back"><a href={meetingHref(saved.id)} onClick={spaClick(savedMeetingPath, navigate)}>К встрече</a></p>
    <h1>Исходная реплика</h1>
    <section className="ri-card">
      <h2>{saved.title}</h2>
      {segment.startMs !== null && <p className="ri-muted">{segment.startMs / 1000}–{(segment.endMs ?? segment.startMs) / 1000} с</p>}
      {before && <p className="ri-muted">Перед репликой: {before.rawText}</p>}
      <blockquote>{segment.rawText}</blockquote>
      {after && <p className="ri-muted">После реплики: {after.rawText}</p>}
    </section>
  </>
}

export default function MeetingImportScreen({ meetingId, segmentId, shared = false, embedded = false, navigate }: ImportRoute) {
  const access = shared ? sharedMeetings : localMeetings
  const content = (
    <>
      <style>{styles}</style>
      {meetingId ? (
        <SavedRoute
          access={access}
          key={JSON.stringify([meetingId, segmentId, shared])}
          meetingId={meetingId}
          segmentId={segmentId}
          navigate={navigate}
        />
      ) : (
        <MeetingIndex access={access} navigate={navigate} />
      )}
    </>
  )
  if (embedded) {
    return (
      <section className="replica-import" aria-label="Импорт и список встреч">
        {content}
      </section>
    )
  }
  return <main className="replica-import">{content}</main>
}
