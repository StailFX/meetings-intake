import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { getMeeting, getSegment, importMeeting, listMeetings, meetingFormError, type Meeting, type MeetingCursor, type MeetingDetails, type SegmentContext } from './meetingStorage'
import { decodeTranscriptFile, IMPORT_LIMITS, parseTranscript, type Segment, type SourceKind } from './transcript'
import styles from './meetings.css?inline'

const PREVIEW_LIMIT = 50

export type MeetingLinks = {
  protocolHref?: (meetingId: string) => string
  sourceHref?: (meetingId: string, segmentId: string) => string
}

function meetingHref(id: string) {
  return `/meetings/${encodeURIComponent(id)}`
}

function segmentHref(meetingId: string, segmentId: string) {
  return `${meetingHref(meetingId)}/segments/${encodeURIComponent(segmentId)}`
}

function formatDate(date: string) {
  return date.split('-').reverse().join('.')
}

function todayIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat('en', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  return ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-')
}

function timecode(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function message(error: unknown, fallback: string) {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'В браузере закончилось место для хранения. Освободи место и повтори сохранение.'
  }
  return error instanceof Error ? error.message : fallback
}

function useRead<T>(load: () => Promise<T | undefined>, key: string) {
  const [state, setState] = useState<{ value?: T; loading: boolean; error: string }>({ loading: true, error: '' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    load().then((value) => {
      if (active) setState({ value, loading: false, error: '' })
    }).catch(() => {
      if (active) setState({ loading: false, error: 'Не удалось прочитать данные встречи.' })
    })
    return () => { active = false }
  }, [key, attempt])
  return { ...state, retry: () => {
    setState({ loading: true, error: '' })
    setAttempt((number) => number + 1)
  } }
}

function ReadState({ loading, error, missing, retry }: { loading: boolean; error: string; missing: string; retry: () => void }) {
  if (loading) return <p role="status">Загружаем…</p>
  if (error) return <><p role="alert">{error}</p><button className="rm-alt" type="button" onClick={retry}>Повторить</button></>
  return <p>{missing}</p>
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="replica-meetings">
      <style>{styles}</style>
      <aside className="rm-nav">
        <a className="rm-brand" href="/"><span aria-hidden="true">▮▏</span> Реплика</a>
        <nav aria-label="Рабочее пространство"><a href="/meetings" aria-current="page">Встречи</a></nav>
      </aside>
      <div className="rm-workspace">
        <header className="rm-top">Команда <span>/</span> Встречи</header>
        <main className="rm-main">{children}</main>
      </div>
    </div>
  )
}

function MeetingList({ teamId }: { teamId: string }) {
  const first = useRead(() => listMeetings(teamId), teamId)
  const [extra, setExtra] = useState<Meeting[]>([])
  const [next, setNext] = useState<MeetingCursor | null>()
  const [loadingMore, setLoadingMore] = useState(false)
  const [pagingError, setPagingError] = useState('')
  const cursor = next === undefined ? first.value?.next : next

  async function loadMore() {
    if (!cursor || loadingMore) return
    setLoadingMore(true)
    setPagingError('')
    try {
      const page = await listMeetings(teamId, cursor)
      setExtra((items) => [...items, ...page.items])
      setNext(page.next)
    } catch {
      setPagingError('Не удалось загрузить следующие встречи.')
    } finally { setLoadingMore(false) }
  }

  return (
    <>
      <div className="rm-heading"><h1>Встречи</h1><a className="rm-button" href="/meetings/new">Импортировать расшифровку</a></div>
      <div className="rm-box">
        <h2>Сохранённые встречи</h2>
        {!first.value ? <ReadState {...first} missing="Встреч пока нет." /> : (
          first.value.items.length > 0 ? <ul className="rm-list">
            {[...first.value.items, ...extra].map((meeting) => <li key={meeting.id}>
              <a href={meetingHref(meeting.id)}>{meeting.title}</a>
              <span>{formatDate(meeting.date)} · {meeting.timeZone} · Реплик: {meeting.segmentCount}</span>
            </li>)}
          </ul> : <p>Пока нет сохранённых встреч. Импортируй первую расшифровку.</p>
        )}
        {pagingError && <p role="alert">{pagingError}</p>}
        {cursor && <button className="rm-alt" type="button" disabled={loadingMore} onClick={loadMore}>
          {loadingMore ? 'Загружаем…' : 'Показать ещё'}
        </button>}
      </div>
    </>
  )
}

type Field = 'title' | 'date' | 'timeZone' | 'source' | 'submit'
type FormError = { field: Field; message: string }

function ImportForm({ teamId, meeting }: { teamId: string; meeting?: Meeting }) {
  const [title, setTitle] = useState(meeting?.title ?? '')
  const [timeZone, setTimeZone] = useState(meeting?.timeZone ?? 'Europe/Moscow')
  const [date, setDate] = useState(() => meeting?.date ?? todayIn(timeZone))
  const [sourceKind, setSourceKind] = useState<SourceKind>('text')
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState('')
  const [preview, setPreview] = useState<Segment[] | null>(null)
  const [error, setError] = useState<FormError | null>(null)
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const revisionRequest = useRef<{ id: string; input: string } | null>(null)
  const loadedFile = useRef(0)

  function clearSourceError() {
    setPreview(null)
    setError((current) => current?.field === 'source' ? null : current)
  }

  function changedText(value: string) {
    setText(value)
    clearSourceError()
  }

  async function selectFile(file?: File) {
    if (!file) return
    const selection = ++loadedFile.current
    clearSourceError()
    setReading(true)
    try {
      if (!/\.(?:txt|json)$/i.test(file.name)) throw new Error('Выбери файл TXT или JSON.')
      if (file.size > IMPORT_LIMITS.bytes) throw new Error('Файл должен занимать не больше 2 МиБ.')
      const contents = decodeTranscriptFile(await file.arrayBuffer())
      if (selection !== loadedFile.current) return
      setSourceKind(/\.json$/i.test(file.name) ? 'glossa-json' : 'text')
      setText(contents)
      setFileName(file.name)
    } catch (problem) {
      if (selection === loadedFile.current) setError({ field: 'source', message: message(problem, 'Не удалось открыть файл.') })
    } finally {
      if (selection === loadedFile.current) setReading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function showPreview() {
    try {
      setPreview(parseTranscript(text, sourceKind, 'preview').segments)
      setError(null)
    } catch (problem) {
      setPreview(null)
      setError({ field: 'source', message: message(problem, 'Проверь расшифровку.') })
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || reading) return
    const invalid = meetingFormError(title, date, timeZone)
    if (invalid) {
      setError(invalid)
      return
    }
    let segments
    try {
      segments = parseTranscript(text, sourceKind, 'preview').segments
    } catch (problem) {
      setPreview(null)
      setError({ field: 'source', message: message(problem, 'Проверь расшифровку.') })
      return
    }
    setPreview(segments)
    setError(null)
    setBusy(true)
    const input = JSON.stringify([title.trim(), date, timeZone.trim(), sourceKind, text])
    if (revisionRequest.current?.input !== input) revisionRequest.current = { id: crypto.randomUUID(), input }
    try {
      const result = await importMeeting({
        teamId, requestId: revisionRequest.current.id, title, date, timeZone, sourceKind, original: text,
        previous: meeting ? { meetingId: meeting.id, expectedRevisionId: meeting.sourceRevisionId } : undefined,
      })
      window.location.assign(`${meetingHref(result.meetingId)}?saved=1`)
    } catch (problem) {
      setError({ field: 'submit', message: message(problem, 'Не удалось сохранить встречу.') })
      setBusy(false)
    }
  }

  const sourceIssue = error?.field === 'source'
  const fieldError = (field: Field) => error?.field === field ? <span id={`rm-${field}-error`} className="rm-error" role="alert">{error.message}</span> : null
  const fieldProps = (field: Field) => ({
    'aria-invalid': error?.field === field || undefined,
    'aria-describedby': error?.field === field ? `rm-${field}-error` : undefined,
  })

  return (
    <>
      <a className="rm-back" href={meeting ? meetingHref(meeting.id) : '/meetings'}>← {meeting ? 'К встрече' : 'Все встречи'}</a>
      <h1>{meeting ? 'Новая редакция расшифровки' : 'Импорт расшифровки'}</h1>
      <div className="rm-hero"><h2>{title.trim() || 'Новая встреча'}</h2><p>{date ? formatDate(date) : 'Дата не указана'} · {timeZone}</p></div>
      <form className="rm-grid" onSubmit={save} noValidate>
        <fieldset className="rm-box" disabled={busy || reading}>
          <legend>Данные встречи</legend>
          <div className="rm-fields">
            <label>Название<input value={title} required maxLength={200} onChange={(event) => setTitle(event.currentTarget.value)} {...fieldProps('title')} />{fieldError('title')}</label>
            <label>Дата<input type="date" value={date} required onChange={(event) => setDate(event.currentTarget.value)} {...fieldProps('date')} />{fieldError('date')}</label>
            <label>Часовой пояс<input value={timeZone} required maxLength={80} onChange={(event) => setTimeZone(event.currentTarget.value)} {...fieldProps('timeZone')} />{fieldError('timeZone')}</label>
          </div>
          <label>Формат
            <select aria-label="Формат" value={sourceKind} onChange={(event) => {
              setSourceKind(event.currentTarget.value === 'text' ? 'text' : 'glossa-json')
              clearSourceError()
            }}>
              <option value="text">Текст / TXT</option>
              <option value="glossa-json">JSON Glossa</option>
            </select>
          </label>
          <label>Файл TXT или JSON
            <input ref={inputRef} type="file" accept=".txt,.json,text/plain,application/json" onChange={(event) => { void selectFile(event.currentTarget.files?.[0]) }} />
            {fileName && <span className="rm-muted">{fileName}</span>}
          </label>
          <label>Расшифровка
            <textarea rows={9} value={text} onChange={(event) => changedText(event.currentTarget.value)} {...fieldProps('source')} />
            {sourceIssue ? fieldError('source') : <span className="rm-muted">TXT или JSON в UTF-8, до 2 МиБ.</span>}
          </label>
          <div className="rm-actions">
            <button type="button" className="rm-alt" onClick={showPreview}>Предпросмотр</button>
            <button type="submit" className="rm-button">{meeting ? 'Сохранить новую редакцию' : 'Сохранить встречу'}</button>
          </div>
          {(busy || reading) && <p role="status">{busy ? 'Сохраняем встречу…' : 'Читаем файл…'}</p>}
          {fieldError('submit')}
        </fieldset>
        <section className="rm-box">
          <h2>Предпросмотр</h2>
          {preview ? (
            <><p role="status">Реплик: {preview.length}{preview.length > PREVIEW_LIMIT ? ` · Показаны первые ${PREVIEW_LIMIT}` : ''}</p>
              <ol className="rm-preview">{preview.slice(0, PREVIEW_LIMIT).map((segment) => <li key={segment.id}><SegmentLine {...segment} /></li>)}</ol>
            </>
          ) : <p>Вставь расшифровку или выбери файл, чтобы увидеть реплики.</p>}
          <p className="rm-muted">Данные сохраняются в этом браузере. При очистке данных сайта встречи удалятся.</p>
        </section>
      </form>
    </>
  )
}

function SegmentLine({ rawText, startMs, sourceSpeaker }: Pick<Segment, 'rawText' | 'startMs' | 'sourceSpeaker'>) {
  return (
    <div>
      {(startMs !== null || sourceSpeaker) && <div className="rm-caption">
        {startMs !== null && <span>{timecode(startMs)}</span>}
        {sourceSpeaker && <span>{sourceSpeaker}</span>}
      </div>}
      <p className="rm-transcript">{rawText}</p>
    </div>
  )
}

function MeetingCard({ meeting, segments, links }: MeetingDetails & { links?: MeetingLinks }) {
  const [shown, setShown] = useState(PREVIEW_LIMIT)
  const saved = new URLSearchParams(location.search).has('saved')
  return (
    <>
      <a className="rm-back" href="/meetings">← Все встречи</a>
      <div className="rm-heading">
        <h1>{meeting.title}</h1>
        <div className="rm-actions">
          {links?.protocolHref && <a className="rm-button" href={links.protocolHref(meeting.id)}>Открыть протокол</a>}
          <a className="rm-alt" href={`${meetingHref(meeting.id)}/reimport`}>Загрузить новую редакцию</a>
        </div>
      </div>
      {saved && <p className="rm-saved" role="status">Расшифровка сохранена.</p>}
      <div className="rm-box">
        <h2>Реплики встречи</h2>
        <p>{formatDate(meeting.date)} · {meeting.timeZone} · Реплик: {segments.length}</p>
        <ol className="rm-preview">
          {segments.slice(0, shown).map((segment) => <li key={segment.id}>
            <SegmentLine {...segment} />
            <a className="rm-back" href={links?.sourceHref?.(meeting.id, segment.id) ?? segmentHref(meeting.id, segment.id)}>Открыть реплику {segment.ordinal + 1}</a>
          </li>)}
        </ol>
        {segments.length > shown && <button className="rm-alt" type="button" onClick={() => setShown(shown + PREVIEW_LIMIT)}>Показать ещё реплики</button>}
      </div>
    </>
  )
}

function MeetingRoute({ teamId, id, reimport, links }: { teamId: string; id: string; reimport?: boolean; links?: MeetingLinks }) {
  const state = useRead(() => getMeeting(teamId, id), id)
  if (state.value) return reimport ? <ImportForm teamId={teamId} meeting={state.value.meeting} /> : <MeetingCard {...state.value} links={links} />
  return <><h1>Встреча</h1><ReadState {...state} missing="Встреча не найдена в этом браузере." /><a className="rm-back" href="/meetings">← Все встречи</a></>
}

function SegmentRoute({ teamId, id, segmentId }: { teamId: string; id: string; segmentId: string }) {
  const state = useRead<SegmentContext>(() => getSegment(teamId, id, segmentId), segmentId)
  const data = state.value
  return (
    <>
      <a className="rm-back" href={meetingHref(id)}>← К встрече</a>
      <h1>Исходная реплика</h1>
      {data ? <div className="rm-box">
        <ol className="rm-preview">
          {[data.previous, data.segment, data.next].map((segment) => segment && <li key={segment.id} className={segment.id === segmentId ? 'rm-highlight' : undefined}>
            <SegmentLine {...segment} />
            {segment.id !== segmentId && <a className="rm-back" href={segmentHref(id, segment.id)}>Открыть реплику {segment.ordinal + 1}</a>}
          </li>)}
        </ol>
      </div> : <ReadState {...state} missing="Реплика не найдена в этом браузере." />}
    </>
  )
}

type Route = { page: 'list' } | { page: 'new' } | { page: 'meeting' | 'reimport'; id: string } | { page: 'segment'; id: string; segmentId: string }

export function matchMeetingRoute(path: string): Route | null {
  if (/^\/meetings\/?$/.test(path)) return { page: 'list' }
  if (/^\/meetings\/new\/?$/.test(path)) return { page: 'new' }
  const meeting = /^\/meetings\/([\w-]+)(?:\/(reimport|segments\/([\w-]+)))?\/?$/.exec(path)
  if (!meeting) return null
  if (meeting[3]) return { page: 'segment', id: meeting[1], segmentId: meeting[3] }
  return { page: meeting[2] ? 'reimport' : 'meeting', id: meeting[1] }
}

export default function MeetingsScreen({ route, teamId = 'demo', links }: { route: Route; teamId?: string; links?: MeetingLinks }) {
  return <Layout key={teamId}>{
    route.page === 'list' ? <MeetingList teamId={teamId} /> :
    route.page === 'new' ? <ImportForm teamId={teamId} /> :
    route.page === 'segment' ? <SegmentRoute teamId={teamId} id={route.id} segmentId={route.segmentId} /> :
    <MeetingRoute teamId={teamId} id={route.id} reimport={route.page === 'reimport'} links={links} />
  }</Layout>
}
