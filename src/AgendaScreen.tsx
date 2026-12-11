import { useState, useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import sample from '../fixtures/agenda_sample.json'
import board from '../fixtures/team_board_sample.json'
import { agendaText, formatDate, isPositiveMinutes, listAgendaSources, moveTopic, sourceKey, totalMinutes, validationError, type Agenda, type AgendaItem, type AgendaSource } from './agendaModel'
import { AgendaConflict, getAgenda, listAgendas, saveAgenda } from './agendaStorage'
import styles from './agenda.css?inline'

const sources = listAgendaSources(board)
const meetingNames = new Map(board.meetings.map((meeting) => [meeting.id, meeting.title]))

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
  const [agendas, setAgendas] = useState<Agenda[] | null>(null)
  const [error, setError] = useState('')
  const [openingDemo, setOpeningDemo] = useState(false)

  function load() {
    setError('')
    listAgendas(board.teamId).then(setAgendas).catch(() => setError('Не удалось загрузить повестки.'))
  }

  useEffect(load, [])

  async function openDemo() {
    setOpeningDemo(true)
    setError('')
    try {
      const demo = demoAgenda()
      if (!await getAgenda(demo.teamId, demo.id)) {
        try {
          await saveAgenda(demo, 0)
        } catch (error) {
          if (!(error instanceof AgendaConflict)) throw error
        }
      }
      window.location.assign(agendaLink(demo.id))
    } catch {
      setError('Не удалось открыть пример.')
      setOpeningDemo(false)
    }
  }

  return (
    <>
      <div className="ra-heading">
        <h1>Повестки встреч</h1>
        <a className="ra-button" href="/agendas/new">Создать повестку</a>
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
                <a className="ra-agenda-link" href={agendaLink(agenda.id)}>{agenda.title}</a>
                <span>{formatDate(agenda.date)} · {totalMinutes(agenda.items)} мин</span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="ra-alt" onClick={openDemo} disabled={openingDemo}>
          Открыть пример из ТЗ
        </button>
      </section>
    </>
  )
}

function SourcePicker({ added, onAdd }: { added: AgendaItem[]; onAdd: (source: AgendaSource) => void }) {
  const [search, setSearch] = useState('')
  const existing = new Set(added.flatMap((item) => item.ref ? [sourceKey(item.ref)] : []))
  const query = search.trim().toLocaleLowerCase('ru')
  const results = sources.filter((source) => `${source.title} ${source.meeting}`.toLocaleLowerCase('ru').includes(query))

  return (
    <div className="ra-picker">
      <label>Поиск по теме или встрече
        <input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} />
      </label>
      {results.length === 0 && <p>Подходящих вопросов или поручений нет.</p>}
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
  const title = item.title.trim() || `Тема ${index + 1}`
  return (
    <li className="ra-topic">
      <span className="ra-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <div className="ra-topic-fields">
        <label>Тема
          <input required value={item.title} onChange={(event) => update({ title: event.currentTarget.value })} />
        </label>
        {item.ref && <span className="ra-source">Из встречи «{meetingNames.get(item.ref.meetingId) ?? item.ref.meetingId}» · {item.ref.kind === 'question' ? 'вопрос' : 'поручение'}</span>}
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
      const saved = await saveAgenda(agenda, agenda.revision)
      setAgenda(saved)
      if (initial.revision === 0) history.replaceState(null, '', agendaLink(saved.id))
      setConflict(false)
      setStatus('Повестка сохранена.')
    } catch (error) {
      setConflict(error instanceof AgendaConflict)
      setError(error instanceof AgendaConflict ? error.message : 'Не удалось сохранить повестку.')
    } finally {
      setBusy(false)
    }
  }

  async function reloadSaved() {
    setBusy(true)
    try {
      const saved = await getAgenda(agenda.teamId, agenda.id)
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
      <a className="ra-back" href="/agendas">← Все повестки</a>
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
  const [agenda, setAgenda] = useState<Agenda | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAgenda(board.teamId, id).then((saved) => {
      if (!active) return
      if (saved) setAgenda(saved)
      else setError('Эта повестка не найдена в данном браузере.')
    }).catch(() => { if (active) setError('Не удалось открыть повестку.') })
    return () => { active = false }
  }, [id])

  if (agenda) return <AgendaEditor initial={agenda} />
  if (error) return <><h1>Повестка встречи</h1><p role="alert">{error}</p><a href="/agendas">Все повестки</a></>
  return <p role="status">Загружаем повестку…</p>
}

function NewAgenda() {
  const [initial] = useState(newAgenda)
  return <AgendaEditor initial={initial} />
}

export default function AgendaScreen({ id }: { id?: string }) {
  return (
    <Layout>
      {id === 'new' ? <NewAgenda /> : id ? <OpenAgenda key={id} id={id} /> : <AgendaList />}
    </Layout>
  )
}
