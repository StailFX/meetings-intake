import { useState, useEffect, useRef, useContext, type FormEvent, type ReactNode } from 'react'
import sample from '../fixtures/agenda_sample.json'
import board from '../fixtures/team_board_sample.json'
import { agendaText, formatDate, isPositiveMinutes, moveTopic, sourceKey, totalMinutes, validationError, type Agenda, type AgendaItem, type AgendaSource } from './agendaModel'
import { AgendaConflict } from './agendaStorage'
import { agendaPreviewServices, AgendaServiceContext, type AgendaServices } from './agendaServices'
import styles from './agenda.css?inline'

const meetingNames = new Map(board.meetings.map((meeting) => [meeting.id, meeting.title]))

function agendaLink(services: AgendaServices, id?: string) {
  return services.agendaHref?.(id) ?? (id ? `/agendas/${encodeURIComponent(id)}` : '/agendas')
}

function dateToday() {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function newAgenda(teamId: string): Agenda {
  return {
    id: crypto.randomUUID(),
    teamId,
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
      ref: item.ref ? {
        ...item.ref,
        kind: item.ref.kind === 'question' ? 'question' : 'task',
      } : null,
    })),
  }
}

function Layout({ children }: { children: ReactNode }) {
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

function AgendaList() {
  const services = useContext(AgendaServiceContext)
  const [agendas, setAgendas] = useState<Agenda[] | null>(null)
  const [error, setError] = useState('')
  const [openingDemo, setOpeningDemo] = useState(false)

  function load() {
    setError('')
    services.listAgendas(services.teamId).then(setAgendas).catch(() => setError('Не удалось загрузить повестки.'))
  }

  useEffect(load, [services])

  async function openDemo() {
    setOpeningDemo(true)
    setError('')
    try {
      const demo = demoAgenda()
      if (!await services.getAgenda(demo.teamId, demo.id)) {
        try {
          await services.saveAgenda(demo, 0)
        } catch (error) {
          if (!(error instanceof AgendaConflict)) throw error
        }
      }
      window.location.assign(agendaLink(services, demo.id))
    } catch {
      setError('Не удалось открыть пример.')
      setOpeningDemo(false)
    }
  }

  return (
    <>
      <div className="ra-heading">
        <h1>Повестки встреч</h1>
        <a className="ra-button" href={agendaLink(services, 'new')}>Создать повестку</a>
      </div>
      <section className="ra-box">
        <h2>Сохранённые повестки</h2>
        {error && <p role="alert">{error} <button type="button" className="ra-alt" onClick={load}>Повторить</button></p>}
        {!agendas && !error && <p role="status">Загружаем повестки…</p>}
        {agendas?.length === 0 && <p>Пока нет сохранённых повесток.</p>}
        {agendas && agendas.length > 0 && (
          <ul className="ra-list">
            {agendas.map((agenda) => (
              <li key={agenda.id}>
                <a className="ra-agenda-link" href={agendaLink(services, agenda.id)}>{agenda.title}</a>
                <span>{formatDate(agenda.date)} · {totalMinutes(agenda.items)} мин</span>
              </li>
            ))}
          </ul>
        )}
        {services === agendaPreviewServices && <button type="button" className="ra-alt" onClick={openDemo} disabled={openingDemo}>
          Открыть пример повестки
        </button>}
      </section>
    </>
  )
}

function SourcePicker({ added, onAdd }: { added: AgendaItem[]; onAdd: (source: AgendaSource) => void }) {
  const services = useContext(AgendaServiceContext)
  const [search, setSearch] = useState('')
  const [sources, setSources] = useState<readonly AgendaSource[] | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    services.listCandidates(services.teamId).then((candidates) => {
      if (active) setSources(candidates)
    }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [services, attempt])

  const existing = new Set(added.flatMap((item) => item.ref ? [sourceKey(item.ref)] : []))
  const query = search.trim().toLocaleLowerCase('ru')
  const results = sources?.filter((source) => `${source.title} ${source.meeting}`.toLocaleLowerCase('ru').includes(query)) ?? []

  return (
    <div className="ra-picker">
      <label>Поиск по теме или встрече
        <input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
      </label>
      {error && <p role="alert">Не удалось загрузить темы. <button className="ra-alt" type="button" onClick={() => {
        setError(false)
        setAttempt((number) => number + 1)
      }}>Повторить</button></p>}
      {!sources && !error && <p role="status">Загружаем вопросы и поручения…</p>}
      {sources && results.length === 0 && <p>Подходящих вопросов или поручений нет.</p>}
      <ul className="ra-list">
        {results.map((source) => {
          const alreadyAdded = existing.has(sourceKey(source.ref))
          return (
            <li key={sourceKey(source.ref)}>
              <div><strong>{source.title}</strong><span>{source.ref.kind === 'question' ? 'Вопрос' : 'Поручение'} · {source.meeting}</span></div>
              <button type="button" className="ra-alt" disabled={alreadyAdded} onClick={() => onAdd(source)}
                aria-label={alreadyAdded ? `Добавлено: ${source.title}` : `Добавить: ${source.title}`}>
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
  update: (patch: Partial<AgendaItem>) => void
  move: (delta: -1 | 1) => void
  remove: () => void
}

function TopicEditor({ item, index, count, update, move, remove }: TopicEditorProps) {
  const services = useContext(AgendaServiceContext)
  const title = item.title.trim() || `Тема ${index + 1}`
  const href = item.ref ? services.sourceHref?.(item.ref) : undefined
  return (
    <li className="ra-topic">
      <span className="ra-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <div className="ra-topic-fields">
        <label>Тема
          <input required value={item.title} onChange={(event) => update({ title: event.currentTarget.value })} />
        </label>
        {item.ref && <span className="ra-source">
          Из встречи «{item.sourceMeetingTitle ?? (services === agendaPreviewServices ? meetingNames.get(item.ref.meetingId) : undefined) ?? item.ref.meetingId}» · {item.ref.kind === 'question' ? 'вопрос' : 'поручение'}
          {href && <> · <a href={href}>Открыть источник</a></>}
        </span>}
        <label>Ведущий
          <input value={item.lead} placeholder="Не назначен" onChange={(event) => update({ lead: event.currentTarget.value })} />
        </label>
        <label>Минуты
          <input type="number" min="1" step="1" required value={item.minutes} onChange={(event) => update({ minutes: event.currentTarget.value })} />
        </label>
      </div>
      <div className="ra-topic-actions">
        <button type="button" className="ra-alt" onClick={() => move(-1)} disabled={index === 0} aria-label={`Выше: ${title}`}>↑ <span>Выше</span></button>
        <button type="button" className="ra-alt" onClick={() => move(1)} disabled={index === count - 1} aria-label={`Ниже: ${title}`}>↓ <span>Ниже</span></button>
        <button type="button" className="ra-alt ra-delete" onClick={remove} aria-label={`Удалить: ${title}`}>Удалить</button>
      </div>
    </li>
  )
}

function AgendaEditor({ initial }: { initial: Agenda }) {
  const services = useContext(AgendaServiceContext)
  const [agenda, setAgenda] = useState(initial)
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
      sourceMeetingTitle: source?.meeting || undefined,
    }
    const ref = item.ref
    updateItems((items) => ref && items.some((other) => other.ref && sourceKey(other.ref) === sourceKey(ref))
      ? items : [...items, item])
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
      const saved = await services.saveAgenda(agenda, agenda.revision)
      setAgenda(saved)
      if (initial.revision === 0) history.replaceState(null, '', agendaLink(services, saved.id))
      setConflict(false)
      setStatus('Повестка сохранена.')
    } catch (error) {
      const conflicted = error instanceof AgendaConflict || services.isConflict?.(error) === true
      setConflict(conflicted)
      setError(conflicted
        ? 'У повестки уже есть более новая версия. Твои правки остаются в форме.'
        : 'Не удалось сохранить повестку.')
    } finally {
      setBusy(false)
    }
  }

  async function reloadSaved() {
    setBusy(true)
    try {
      const saved = await services.getAgenda(agenda.teamId, agenda.id)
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
      requestAnimationFrame(() => { previewRef.current?.focus(); previewRef.current?.select() })
    }
  }

  return (
    <>
      <a className="ra-back" href={agendaLink(services)}>← Все повестки</a>
      <h1>Повестка встречи</h1>
      <div className="ra-hero">
        <h2>{agenda.title.trim() || 'Новая повестка'}</h2>
        <p>{formatDate(agenda.date)} · Тем: {agenda.items.length} · {total} мин</p>
        <div className="ra-wave" aria-hidden="true">{[14, 23, 16, 29, 48, 34, 57, 78, 60, 39, 68, 87, 67, 45, 28, 54, 35, 18, 30, 15].map((height, index) =>
          <i key={index} style={{ height: `${height}%` }} />,
        )}</div>
      </div>
      <form onSubmit={save} className="ra-grid">
        <div className="ra-stack">
          <fieldset className="ra-box" disabled={busy}>
            <legend>Данные встречи</legend>
            <div className="ra-meta-fields">
              <label>Название<input required value={agenda.title} onChange={(event) => update({ title: event.currentTarget.value })} /></label>
              <label>Дата<input type="date" required value={agenda.date} onChange={(event) => update({ date: event.currentTarget.value })} /></label>
              <label>Бюджет, мин<input type="number" min="1" step="1" required value={agenda.budgetMinutes}
                onChange={(event) => update({ budgetMinutes: event.currentTarget.value })} /></label>
            </div>
          </fieldset>
          <fieldset className="ra-box" disabled={busy}>
            <legend>Порядок обсуждения</legend>
            {agenda.items.length === 0 && <p>Добавь первую тему вручную или выбери её из прошлых встреч.</p>}
            <ol className="ra-topics">
              {agenda.items.map((item, index) => (
                <TopicEditor key={item.id} item={item} index={index} count={agenda.items.length}
                  update={(patch) => updateItems((items) => items.map((topic) => topic.id === item.id ? { ...topic, ...patch } : topic))}
                  move={(delta) => updateItems((items) => moveTopic(items, item.id, delta))}
                  remove={() => updateItems((items) => items.filter((topic) => topic.id !== item.id))}
                />
              ))}
            </ol>
            <div className="ra-actions">
              <button type="button" className="ra-alt" onClick={() => addTopic()}>Добавить свою тему</button>
              <button type="button" className="ra-alt" aria-expanded={picker} onClick={() => setPicker(!picker)}>
                {picker ? 'Скрыть прошлые встречи' : 'Выбрать из прошлых встреч'}
              </button>
            </div>
            {picker && <SourcePicker added={agenda.items} onAdd={addTopic} />}
          </fieldset>
        </div>
        <aside className="ra-box ra-summary" aria-label="Бюджет времени и действия">
          <h2>Бюджет времени</h2>
          <p className="ra-budget"><strong>{total}</strong> / {budget || '—'} мин</p>
          <progress aria-label="Использованное время" value={budget ? Math.min(total, budget) : 0} max={budget || 1} />
          {over > 0 && <p className="ra-over" role="status">Превышение на {over} мин</p>}
          <div className="ra-summary-actions">
            <button type="submit" className="ra-button" disabled={busy || conflict}>Сохранить повестку</button>
            <button type="button" className="ra-alt" onClick={copy}>Скопировать повестку</button>
            <button type="button" className="ra-text-button" aria-expanded={preview} aria-controls="ra-preview"
              onClick={() => setPreview(!preview)}>{preview ? 'Скрыть предпросмотр' : 'Показать предпросмотр'}</button>
          </div>
          {error && <p role="alert">{error}</p>}
          {conflict && <button type="button" className="ra-alt" onClick={reloadSaved} disabled={busy}>Загрузить сохранённую версию</button>}
          {status && <p role="status">{status}</p>}
          {copyStatus && <p role="status">{copyStatus}</p>}
          <div id="ra-preview" hidden={!preview}>
            <label>Текст повестки<textarea ref={previewRef} rows={10} value={text} readOnly /></label>
          </div>
        </aside>
      </form>
    </>
  )
}

function OpenAgenda({ id }: { id: string }) {
  const services = useContext(AgendaServiceContext)
  const [agenda, setAgenda] = useState<Agenda | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    services.getAgenda(services.teamId, id).then((saved) => {
      if (!active) return
      if (saved) setAgenda(saved)
      else setError('Эта повестка не найдена в данном браузере.')
    }).catch(() => { if (active) setError('Не удалось открыть повестку.') })
    return () => { active = false }
  }, [id, services])

  if (agenda) return <AgendaEditor initial={agenda} />
  if (error) return <><h1>Повестка встречи</h1><p role="alert">{error}</p><a href={agendaLink(services)}>Все повестки</a></>
  return <p role="status">Загружаем повестку…</p>
}

function NewAgenda() {
  const { teamId } = useContext(AgendaServiceContext)
  const [initial] = useState(() => newAgenda(teamId))
  return <AgendaEditor initial={initial} />
}

export default function AgendaScreen({ id, services = agendaPreviewServices }: { id?: string; services?: AgendaServices }) {
  const content = id === 'new' ? <NewAgenda /> : id ? <OpenAgenda key={id} id={id} /> : <AgendaList />
  return (
    <AgendaServiceContext.Provider value={services}>
      {services === agendaPreviewServices ? <Layout>{content}</Layout> :
        <div className="replica-agenda replica-agenda-embedded" key={services.teamId}>
          <style>{styles}</style>
          <div className="ra-main">{content}</div>
        </div>}
    </AgendaServiceContext.Provider>
  )
}
