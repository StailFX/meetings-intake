import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import sample from '../fixtures/agenda_sample.json'
import { routeHref } from './releaseRuntime'
import board from '../fixtures/team_board_sample.json'
import {
  agendaText,
  formatDate,
  isPositiveMinutes,
  listAgendaSources,
  moveTopic,
  sourceKey,
  totalMinutes,
  validationError,
  type Agenda,
  type AgendaItem,
  type AgendaSource,
} from './agendaModel'
import {
  AgendaConflict,
  getAgenda as getLocalAgenda,
  listAgendas as listLocalAgendas,
  saveAgenda as saveLocalAgenda,
} from './agendaStorage'
import styles from './agenda.css?inline'

type MeetingItemSource = {
  source?: { meetingId: string; segmentId: string } | null
  sourceRevisionId?: string
}

export type AgendaHostServices = {
  listAgendas: () => Promise<Agenda[]>
  getAgenda: (id: string) => Promise<Agenda | undefined>
  saveAgenda: (draft: Agenda, expectedRevision: number) => Promise<Agenda>
  listMeetings: () => Promise<{ id: string; title: string }[]>
  listTasks: () => Promise<({ id: string; meetingId: string; title: string; assignee?: string | null; status: string } & MeetingItemSource)[]>
  listQuestions: () => Promise<({ id: string; meetingId: string; text: string; status: string } & MeetingItemSource)[]>
  subscribe?: (entity: 'run' | 'task' | 'question' | 'agenda', fn: () => void) => () => void
}

export type AgendaHostContext = {
  embedded?: boolean
  navigate?: (path: string) => void
  services?: AgendaHostServices
}

const defaultSources = listAgendaSources(board)
const defaultMeetingNames = new Map(board.meetings.map((meeting) => [meeting.id, meeting.title]))

function agendaLink(id: string) {
  return `/agendas/${encodeURIComponent(id)}`
}

function dateToday() {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function newAgenda(): Agenda {
  return {
    id: crypto.randomUUID(),
    teamId: board.teamId,
    revision: 0,
    title: '',
    date: dateToday(),
    budgetMinutes: '20',
    items: [],
  }
}

function demoAgenda(): Agenda {
  return {
    id: 'demo-agenda',
    teamId: board.teamId,
    revision: 0,
    title: sample.title,
    date: sample.date,
    budgetMinutes: String(sample.budgetMinutes),
    items: sample.items.map((item) => ({
      ...item,
      lead: item.lead ?? '',
      minutes: String(item.minutes),
      ref: item.ref
        ? {
            ...item.ref,
            kind: item.ref.kind === 'question' ? 'question' : 'task',
          }
        : null,
    })),
  }
}

function SpaLink({
  href,
  className,
  navigate,
  children,
}: {
  href: string
  className?: string
  navigate?: (path: string) => void
  children: ReactNode
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!navigate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(href)
  }
  return (
    <a className={className} href={routeHref(href)} onClick={onClick}>
      {children}
    </a>
  )
}

function Layout({ embedded, children }: { embedded?: boolean; children: ReactNode }) {
  if (embedded) {
    return (
      <div className="replica-agenda ra-embedded">
        <style>{styles}</style>
        <div className="ra-embedded-inner">{children}</div>
      </div>
    )
  }
  return (
    <div className="replica-agenda">
      <style>{styles}</style>
      <aside className="ra-nav">
        <a className="ra-brand" href="/"><span aria-hidden="true">▮▏</span> Реплика</a>
        <nav aria-label="Рабочее пространство">
          <a href="/agendas" aria-current="page">Повестка</a>
        </nav>
      </aside>
      <div className="ra-workspace">
        <header className="ra-top">Команда <span>/</span> Повестка</header>
        <main className="ra-main">{children}</main>
      </div>
    </div>
  )
}

function AgendaList({ host }: { host?: AgendaHostContext }) {
  const [agendas, setAgendas] = useState<Agenda[] | null>(null)
  const [error, setError] = useState('')
  const [openingDemo, setOpeningDemo] = useState(false)
  const services = host?.services

  const load = useCallback(() => {
    setError('')
    const promise = services ? services.listAgendas() : listLocalAgendas(board.teamId)
    promise.then(setAgendas).catch(() => setError('Не удалось загрузить повестки.'))
  }, [services])

  useEffect(() => {
    load()
    const unsub = services?.subscribe?.('agenda', load)
    return () => unsub?.()
  }, [load, services])

  async function openDemo() {
    setOpeningDemo(true)
    setError('')
    try {
      const demo = demoAgenda()
      const existing = services ? await services.getAgenda(demo.id) : await getLocalAgenda(demo.teamId, demo.id)
      if (!existing) {
        try {
          if (services) await services.saveAgenda(demo, 0)
          else await saveLocalAgenda(demo, 0)
        } catch (err) {
          if (!(err instanceof AgendaConflict)) throw err
        }
      }
      if (host?.navigate) host.navigate(agendaLink(demo.id))
      else window.location.assign(agendaLink(demo.id))
    } catch {
      setError('Не удалось открыть пример.')
      setOpeningDemo(false)
    }
  }

  return (
    <>
      <div className="ra-heading">
        <div>
          <p className="ra-eyebrow">Реплика / Подготовка</p>
          <h1>Повестки встреч</h1>
        </div>
        <SpaLink className="ra-button" href="/agendas/new" navigate={host?.navigate}>
          Создать повестку
        </SpaLink>
      </div>
      <section className="ra-box">
        <h2>Сохранённые повестки</h2>
        {error && (
          <p role="alert">
            {error}{' '}
            <button type="button" className="ra-alt" onClick={load}>
              Повторить
            </button>
          </p>
        )}
        {!agendas && !error && (
          <div role="status" className="ra-skeleton-stack" aria-busy="true">
            <div className="ra-skeleton ra-skel-row" />
            <div className="ra-skeleton ra-skel-row" />
            <span className="ra-sr-only">Загружаем повестки…</span>
          </div>
        )}
        {agendas?.length === 0 && <p>Пока нет сохранённых повесток.</p>}
        {agendas && agendas.length > 0 && (
          <ul className="ra-list">
            {agendas.map((agenda) => (
              <li key={agenda.id}>
                <SpaLink className="ra-agenda-link" href={agendaLink(agenda.id)} navigate={host?.navigate}>
                  {agenda.title}
                </SpaLink>
                <span className="ra-num">
                  {formatDate(agenda.date)} · {totalMinutes(agenda.items)} мин
                </span>
              </li>
            ))}
          </ul>
        )}
        {!services && <button type="button" className="ra-alt" onClick={() => void openDemo()} disabled={openingDemo}>
          Открыть пример повестки
        </button>}
      </section>
    </>
  )
}

function SourcePicker({
  added,
  sources,
  onAdd,
}: {
  added: AgendaItem[]
  sources: AgendaSource[]
  onAdd: (source: AgendaSource) => void
}) {
  const [search, setSearch] = useState('')
  const existing = new Set(added.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
  const query = search.trim().toLocaleLowerCase('ru')
  const results = sources.filter((source) =>
    `${source.title} ${source.meeting}`.toLocaleLowerCase('ru').includes(query),
  )

  return (
    <div className="ra-picker">
      <label>
        Поиск по теме или встрече
        <input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
      </label>
      {results.length === 0 && <p>Подходящих вопросов или поручений нет.</p>}
      <ul className="ra-list">
        {results.map((source) => {
          const alreadyAdded = existing.has(sourceKey(source.ref))
          return (
            <li key={sourceKey(source.ref)}>
              <div>
                <strong>{source.title}</strong>
                <span>
                  {source.ref.kind === 'question' ? 'Вопрос' : 'Поручение'} · {source.meeting}
                </span>
              </div>
              <button
                type="button"
                className="ra-alt"
                disabled={alreadyAdded}
                onClick={() => onAdd(source)}
                aria-label={alreadyAdded ? `Добавлено: ${source.title}` : `Добавить: ${source.title}`}
              >
                {alreadyAdded ? 'Добавлено' : 'Добавить'}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type TopicEditorProps = {
  item: AgendaItem
  index: number
  count: number
  sourceHref?: string
  meetingNames: Map<string, string>
  update: (patch: Partial<AgendaItem>) => void
  move: (delta: -1 | 1) => void
  remove: () => void
}

function TopicEditor({ item, index, count, meetingNames, sourceHref, update, move, remove }: TopicEditorProps) {
  const title = item.title.trim() || `Тема ${index + 1}`
  return (
    <li className="ra-topic">
      <span className="ra-number" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="ra-topic-fields">
        <label>
          Тема
          <input required value={item.title} onChange={(event) => update({ title: event.currentTarget.value })} />
        </label>
        {item.ref && (
          <span className="ra-source">
            Из встречи «{meetingNames.get(item.ref.meetingId) ?? item.ref.meetingId}» ·{' '}
            {item.ref.kind === 'question' ? 'вопрос' : 'поручение'}{' '}
            {sourceHref && <a href={routeHref(sourceHref)} target="_blank" rel="noreferrer">Открыть исходную реплику</a>}
          </span>
        )}
        <label>
          Ведущий
          <input
            value={item.lead}
            placeholder="Не назначен"
            onChange={(event) => update({ lead: event.currentTarget.value })}
          />
        </label>
        <label>
          Минуты
          <input
            type="number"
            min="1"
            step="1"
            required
            value={item.minutes}
            onChange={(event) => update({ minutes: event.currentTarget.value })}
          />
        </label>
      </div>
      <div className="ra-topic-actions">
        <button
          type="button"
          className="ra-alt"
          onClick={() => move(-1)}
          disabled={index === 0}
          aria-label={`Выше: ${title}`}
        >
          ↑ <span>Выше</span>
        </button>
        <button
          type="button"
          className="ra-alt"
          onClick={() => move(1)}
          disabled={index === count - 1}
          aria-label={`Ниже: ${title}`}
        >
          ↓ <span>Ниже</span>
        </button>
        <button
          type="button"
          className="ra-alt ra-delete"
          onClick={remove}
          aria-label={`Удалить: ${title}`}
        >
          Удалить
        </button>
      </div>
    </li>
  )
}

function AgendaEditor({ initial, host }: { initial: Agenda; host?: AgendaHostContext }) {
  const services = host?.services
  const [agenda, setAgenda] = useState(initial)
  const [sourceLinks, setSourceLinks] = useState(new Map<string, string>())
  const [sourceError, setSourceError] = useState(false)
  const [sourceAttempt, setSourceAttempt] = useState(0)
  const [sources, setSources] = useState<AgendaSource[]>(() => (services ? [] : defaultSources))
  const [meetingNames, setMeetingNames] = useState<Map<string, string>>(() =>
    services ? new Map() : defaultMeetingNames,
  )
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [busy, setBusy] = useState(false)
  const [picker, setPicker] = useState(false)
  const [preview, setPreview] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const previewRef = useRef<HTMLTextAreaElement>(null)
  const total = totalMinutes(agenda.items)
  const budget = isPositiveMinutes(agenda.budgetMinutes) ? Number(agenda.budgetMinutes) : 0
  const over = budget > 0 ? Math.max(total - budget, 0) : 0
  const text = agendaText(agenda)

  useEffect(() => {
    if (!services) return
    let active = true
    let latest = 0
    async function loadSources() {
      const generation = ++latest
      setSourceError(false)
      try {
        const [meetings, tasks, questions] = await Promise.all([
          services!.listMeetings(),
          services!.listTasks(),
          services!.listQuestions(),
        ])
        if (!active || generation !== latest) return
        const links = new Map<string, string>()
        for (const [kind, items] of [['task', tasks], ['question', questions]] as const) {
          for (const item of items) {
            if (item.source?.meetingId !== item.meetingId || !item.source.segmentId) continue
            const path = `/sources/${encodeURIComponent(item.meetingId)}/segments/${encodeURIComponent(item.source.segmentId)}`
            const revision = item.sourceRevisionId ? `?revisionId=${encodeURIComponent(item.sourceRevisionId)}` : ''
            links.set(sourceKey({ kind, meetingId: item.meetingId, id: item.id }), path + revision)
          }
        }
        setSourceLinks(links)
        setMeetingNames(new Map(meetings.map((m) => [m.id, m.title])))
        setSources(
          listAgendaSources({
            meetings,
            questions,
            tasks: tasks.map((t) => ({ ...t, assignee: t.assignee ?? null })),
          }),
        )
      } catch {
        if (active && generation === latest) setSourceError(true)
      }
    }
    void loadSources()
    const unsubs = [
      services.subscribe?.('run', () => void loadSources()),
      services.subscribe?.('task', () => void loadSources()),
      services.subscribe?.('question', () => void loadSources()),
    ]
    return () => {
      active = false
      unsubs.forEach((fn) => fn?.())
    }
  }, [services, sourceAttempt])

  function update(patch: Partial<Agenda>) {
    setStatus('')
    setCopyStatus('')
    setAgenda((current) => ({ ...current, ...patch }))
  }

  function updateItems(change: (items: AgendaItem[]) => AgendaItem[]) {
    setStatus('')
    setCopyStatus('')
    setAgenda((current) => ({ ...current, items: change(current.items) }))
  }

  function addTopic(source?: AgendaSource) {
    const item: AgendaItem = {
      id: crypto.randomUUID(),
      title: source?.title ?? '',
      lead: source?.lead ?? '',
      minutes: '5',
      ref: source?.ref ?? null,
    }
    const ref = item.ref
    updateItems((items) =>
      ref && items.some((other) => other.ref && sourceKey(other.ref) === sourceKey(ref))
        ? items
        : [...items, item],
    )
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const validation = validationError(agenda)
    setStatus('')
    setError(validation)
    if (validation) return
    setBusy(true)
    try {
      const saved = services
        ? await services.saveAgenda(agenda, agenda.revision)
        : await saveLocalAgenda(agenda, agenda.revision)
      setAgenda(saved)
      if (initial.revision === 0) history.replaceState(null, '', agendaLink(saved.id))
      setConflict(false)
      setStatus('Повестка сохранена.')
    } catch (err) {
      setConflict(err instanceof AgendaConflict)
      setError(err instanceof AgendaConflict ? err.message : 'Не удалось сохранить повестку.')
    } finally {
      setBusy(false)
    }
  }

  async function reloadSaved() {
    setBusy(true)
    try {
      const saved = services
        ? await services.getAgenda(agenda.id)
        : await getLocalAgenda(agenda.teamId, agenda.id)
      if (!saved) throw new Error('Missing agenda')
      setAgenda(saved)
      setConflict(false)
      setError('')
      setCopyStatus('')
      setStatus('Загружена сохранённая версия.')
    } catch {
      setError('Не удалось загрузить сохранённую версию. Правки остались на экране.')
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    const validation = validationError(agenda)
    if (validation) {
      setCopyStatus(validation)
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus('Повестка скопирована.')
    } catch {
      setPreview(true)
      setCopyStatus('Выдели текст повестки и нажми Ctrl+C.')
      requestAnimationFrame(() => {
        previewRef.current?.focus()
        previewRef.current?.select()
      })
    }
  }

  return (
    <>
      <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>
        ← Все повестки
      </SpaLink>
      <h1>Повестка встречи</h1>
      <div className="ra-hero">
        <h2>{agenda.title.trim() || 'Новая повестка'}</h2>
        <p>
          {formatDate(agenda.date)} · Тем: {agenda.items.length} · {total} мин
        </p>
        <div className="ra-wave" aria-hidden="true">
          {[14, 23, 16, 29, 48, 34, 57, 78, 60, 39, 68, 87, 67, 45, 28, 54, 35, 18, 30, 15].map(
            (height, index) => (
              <i key={index} style={{ height: `${height}%` }} />
            ),
          )}
        </div>
      </div>
      <form onSubmit={(e) => void save(e)} className="ra-grid">
        <div className="ra-stack">
          <fieldset className="ra-box" disabled={busy}>
            <legend>Данные встречи</legend>
            <div className="ra-meta-fields">
              <label>
                Название
                <input
                  required
                  value={agenda.title}
                  onChange={(event) => update({ title: event.currentTarget.value })}
                />
              </label>
              <label>
                Дата
                <input
                  type="date"
                  required
                  value={agenda.date}
                  onChange={(event) => update({ date: event.currentTarget.value })}
                />
              </label>
              <label>
                Бюджет, мин
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={agenda.budgetMinutes}
                  onChange={(event) => update({ budgetMinutes: event.currentTarget.value })}
                />
              </label>
            </div>
          </fieldset>
          <fieldset className="ra-box" disabled={busy}>
            <legend>Порядок обсуждения</legend>
            {agenda.items.length === 0 && (
              <p>Добавь первую тему вручную или выбери её из прошлых встреч.</p>
            )}
            <ol className="ra-topics">
              {agenda.items.map((item, index) => (
                <TopicEditor
                  key={item.id}
                  item={item}
                  index={index}
                  count={agenda.items.length}
                  meetingNames={meetingNames}
                  sourceHref={item.ref ? sourceLinks.get(sourceKey(item.ref)) : undefined}
                  update={(patch) =>
                    updateItems((items) =>
                      items.map((topic) => (topic.id === item.id ? { ...topic, ...patch } : topic)),
                    )
                  }
                  move={(delta) => updateItems((items) => moveTopic(items, item.id, delta))}
                  remove={() => updateItems((items) => items.filter((topic) => topic.id !== item.id))}
                />
              ))}
            </ol>
            <div className="ra-actions">
              <button type="button" className="ra-alt" onClick={() => addTopic()}>
                Добавить свою тему
              </button>
              <button
                type="button"
                className="ra-alt"
                aria-expanded={picker}
                onClick={() => setPicker(!picker)}
              >
                {picker ? 'Скрыть прошлые встречи' : 'Выбрать из прошлых встреч'}
              </button>
            </div>
            {picker && sourceError && <p role="alert">Не удалось загрузить вопросы и поручения.{' '}
              <button type="button" className="ra-alt" onClick={() => setSourceAttempt((attempt) => attempt + 1)}>Повторить</button>
            </p>}
            {picker && !sourceError && <SourcePicker added={agenda.items} sources={sources} onAdd={addTopic} />}
          </fieldset>
        </div>
        <aside className="ra-box ra-summary" aria-label="Бюджет времени и действия">
          <h2>Бюджет времени</h2>
          <p className="ra-budget">
            <strong>{total}</strong> / {budget || '—'} мин
          </p>
          <progress
            aria-label="Использованное время"
            value={budget ? Math.min(total, budget) : 0}
            max={budget || 1}
          />
          {over > 0 && (
            <p className="ra-over" role="status">
              Превышение на {over} мин
            </p>
          )}
          <div className="ra-summary-actions">
            <button type="submit" className="ra-button" disabled={busy || conflict}>
              Сохранить повестку
            </button>
            <button type="button" className="ra-alt" onClick={() => void copy()}>
              Скопировать повестку
            </button>
            <button
              type="button"
              className="ra-text-button"
              aria-expanded={preview}
              aria-controls="ra-preview"
              onClick={() => setPreview(!preview)}
            >
              {preview ? 'Скрыть предпросмотр' : 'Показать предпросмотр'}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {conflict && (
            <button type="button" className="ra-alt" onClick={() => void reloadSaved()} disabled={busy}>
              Загрузить сохранённую версию
            </button>
          )}
          {status && <p role="status">{status}</p>}
          {copyStatus && <p role="status">{copyStatus}</p>}
          <div id="ra-preview" hidden={!preview}>
            <label>
              Текст повестки
              <textarea ref={previewRef} rows={10} value={text} readOnly />
            </label>
          </div>
        </aside>
      </form>
    </>
  )
}

function OpenAgenda({ id, host }: { id: string; host?: AgendaHostContext }) {
  const services = host?.services
  const [agenda, setAgenda] = useState<Agenda | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const promise = services ? services.getAgenda(id) : getLocalAgenda(board.teamId, id)
    promise
      .then((saved) => {
        if (!active) return
        if (saved) setAgenda(saved)
        else setError('Эта повестка не найдена.')
      })
      .catch(() => {
        if (active) setError('Не удалось открыть повестку.')
      })
    return () => {
      active = false
    }
  }, [id, services])

  if (agenda) return <AgendaEditor initial={agenda} host={host} />
  if (error) {
    return (
      <>
        <h1>Повестка встречи</h1>
        <p role="alert">{error}</p>
        <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>
          ← Все повестки
        </SpaLink>
      </>
    )
  }
  return (
    <div role="status" className="ra-box ra-skeleton-stack" aria-busy="true">
      <div className="ra-skeleton ra-skel-title" />
      <div className="ra-skeleton ra-skel-row" />
      <div className="ra-skeleton ra-skel-row" />
      <span className="ra-sr-only">Загружаем повестку…</span>
    </div>
  )
}

function NewAgenda({ host }: { host?: AgendaHostContext }) {
  const [initial] = useState(newAgenda)
  return <AgendaEditor initial={initial} host={host} />
}

export default function AgendaScreen({ id, host }: { id?: string; host?: AgendaHostContext }) {
  return (
    <Layout embedded={host?.embedded}>
      {id === 'new' ? (
        <NewAgenda host={host} />
      ) : id ? (
        <OpenAgenda key={id} id={id} host={host} />
      ) : (
        <AgendaList host={host} />
      )}
    </Layout>
  )
}
