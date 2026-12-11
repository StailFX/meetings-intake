import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiServices, MeetingSummary, SourcePayload } from './apiClient'

const formatDate = (date?: string | null) =>
  date ? date.split('-').reverse().join('.') : 'Дата не указана'

function renderHighlighted(text: string, quotes: string[]) {
  const match = quotes.find((q) => q && text.includes(q))
  if (!match) return text
  const index = text.indexOf(match)
  return (
    <>
      {text.slice(0, index)}
      <mark className="rs-mark">{text.slice(index, index + match.length)}</mark>
      {text.slice(index + match.length)}
    </>
  )
}

export function SourcesScreen({
  meetingId,
  segmentId,
  services,
  navigate,
  onSeedDemo,
}: {
  meetingId?: string
  segmentId?: string
  services: ApiServices
  navigate: (path: string) => void
  onSeedDemo: () => Promise<void>
}) {
  const [meetings, setMeetings] = useState<MeetingSummary[] | null>(null)
  const [source, setSource] = useState<SourcePayload | null>(null)
  const [error, setError] = useState('')
  const [seeding, setSeeding] = useState(false)
  const activeRef = useRef<HTMLElement>(null)

  const load = useCallback(async () => {
    setError('')
    try {
      if (meetingId) {
        setSource(null)
        const payload = await services.getSource(meetingId, segmentId ?? null)
        setSource(payload)
      } else {
        setSource(null)
        const list = await services.listMeetings()
        setMeetings(list)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить исходные реплики.')
    }
  }, [meetingId, segmentId, services])

  useEffect(() => {
    void load()
    const unsub = services.subscribe('run', () => void load())
    return () => unsub()
  }, [load, services])

  useEffect(() => {
    if (segmentId && source) {
      activeRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    }
  }, [segmentId, source])

  async function loadDemo() {
    setSeeding(true)
    try {
      await onSeedDemo()
      await load()
    } finally {
      setSeeding(false)
    }
  }

  if (!meetingId) {
    return (
      <section className="rs-sources" aria-label="Источники и реплики встреч">
        <header className="rs-pagehead">
          <div>
            <p className="rs-eyebrow">Реплика / Источники</p>
            <h1>Реплики встреч</h1>
            <p className="rs-muted">
              Каждое поручение и вопрос связаны с точной репликой из расшифровки.
            </p>
          </div>
          <button type="button" className="rs-btn" onClick={() => navigate('/protocols')}>
            Новый разбор
          </button>
        </header>

        {error && (
          <div className="rs-card rs-error" role="alert">
            <p>{error}</p>
            <button type="button" className="rs-btn rs-btn-alt" onClick={() => void load()}>
              Повторить
            </button>
          </div>
        )}

        {!meetings && !error && (
          <p role="status" className="rs-card">
            Загружаем встречи…
          </p>
        )}

        {meetings && meetings.length === 0 && (
          <div className="rs-card rs-empty-box">
            <h2>Пока нет сохранённых расшифровок</h2>
            <p className="rs-muted">
              Создайте новый разбор в «Протоколе» или загрузите демонстрационные встречи из ТЗ.
            </p>
            <div className="rs-row-actions">
              <button type="button" className="rs-btn" onClick={() => navigate('/protocols')}>
                Перейти к протоколу
              </button>
              <button
                type="button"
                className="rs-btn rs-btn-alt"
                disabled={seeding}
                onClick={() => void loadDemo()}
              >
                {seeding ? 'Загружаем…' : 'Загрузить демо-встречи'}
              </button>
            </div>
          </div>
        )}

        {meetings && meetings.length > 0 && (
          <ul className="rs-meeting-grid">
            {meetings.map((meeting) => (
              <li key={meeting.runId} className="rs-card rs-meeting-card">
                <div className="rs-meeting-top">
                  <span className="rs-pill">
                    {meeting.mode === 'live' ? 'GigaChat' : 'Ручной разбор'}
                  </span>
                  <span className="rs-muted">{formatDate(meeting.meetingDate)}</span>
                </div>
                <h2>{meeting.title}</h2>
                <p className="rs-muted">
                  Участники: {meeting.participants.join(', ') || 'не указаны'}
                </p>
                <p className="rs-muted">
                  Реплик: {meeting.segmentCount} · Поручений: {meeting.publishedCount}/{meeting.actionCount} · Вопросов: {meeting.questionCount}
                </p>
                <div className="rs-row-actions">
                  <button
                    type="button"
                    className="rs-btn"
                    onClick={() => navigate(`/sources/${encodeURIComponent(meeting.id)}`)}
                  >
                    Открыть транскрипт
                  </button>
                  <button
                    type="button"
                    className="rs-btn rs-btn-alt"
                    onClick={() => navigate(`/protocols/${encodeURIComponent(meeting.runId)}`)}
                  >
                    К протоколу →
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    )
  }

  return (
    <section className="rs-sources" aria-label="Исходные реплики встречи">
      <div className="rs-back-row">
        <button type="button" className="rs-link-btn" onClick={() => navigate('/sources')}>
          ← Все встречи
        </button>
      </div>

      {error && (
        <div className="rs-card rs-error" role="alert">
          <h2>Реплика недоступна</h2>
          <p>{error}</p>
          <div className="rs-row-actions">
            <button type="button" className="rs-btn rs-btn-alt" onClick={() => navigate('/sources')}>
              К списку встреч
            </button>
            <button type="button" className="rs-btn" onClick={() => void load()}>
              Повторить
            </button>
          </div>
        </div>
      )}

      {!source && !error && (
        <p role="status" className="rs-card">
          Загружаем реплики встречи…
        </p>
      )}

      {source && (
        <>
          <div className="rs-hero">
            <p className="rs-eyebrow rs-eyebrow-light">Источники · {formatDate(source.meeting.meetingDate)}</p>
            <h1>{source.meeting.title}</h1>
            <p className="rs-hero-meta">
              {source.meeting.timeZone} · Редакция {source.meeting.sourceRevisionId?.slice(0, 8) || 'r1'} ·{' '}
              {source.segments.length} реплик · Аудиозапись не приложена
            </p>
          </div>

          <div className="rs-source-layout">
            <section className="rs-card" aria-label="Транскрипт встречи">
              <div className="rs-box-head">
                <h2>Транскрипт</h2>
                <span className="rs-count">{source.segments.length} реплик</span>
              </div>
              <ol className="rs-segments">
                {source.segments.map((seg, idx) => {
                  const isSelected = seg.id === source.segmentId
                  const quotes = isSelected
                    ? [
                        ...source.linkedTasks.map((t) => t.quote || ''),
                        ...source.linkedQuestions.map((q) => q.quote || ''),
                      ]
                    : []
                  return (
                    <li key={seg.id}>
                      <article
                        ref={isSelected ? activeRef : undefined}
                        className={`rs-segment${isSelected ? ' rs-segment-active' : ''}`}
                      >
                        <div className="rs-segment-head">
                          <span className="rs-stamp">
                            #{String(idx + 1).padStart(2, '0')} · {seg.id}
                          </span>
                          {seg.speaker && <strong>{seg.speaker}</strong>}
                          {isSelected ? (
                            <span className="rs-pill rs-pill-lime">Выбранная реплика</span>
                          ) : (
                            <button
                              type="button"
                              className="rs-link-btn rs-seg-focus"
                              onClick={() =>
                                navigate(
                                  `/sources/${encodeURIComponent(source.meeting.id)}/segments/${encodeURIComponent(seg.id)}`,
                                )
                              }
                            >
                              Ссылка на реплику
                            </button>
                          )}
                        </div>
                        <p className="rs-segment-text">{renderHighlighted(seg.text, quotes)}</p>
                      </article>
                    </li>
                  )
                })}
              </ol>
            </section>

            <aside className="rs-source-aside">
              <section className="rs-card">
                <h2>{source.segmentId ? 'Связано с репликой' : 'Связано со встречей'}</h2>
                {source.linkedTasks.length === 0 && source.linkedQuestions.length === 0 && (
                  <p className="rs-muted">
                    Для этой реплики пока нет опубликованных поручений или вопросов.
                  </p>
                )}

                {source.linkedTasks.length > 0 && (
                  <div className="rs-linked-group">
                    <h3>Поручения</h3>
                    <ul className="rs-linked-list">
                      {source.linkedTasks.map((task) => (
                        <li key={task.id}>
                          <button
                            type="button"
                            className="rs-link-btn"
                            onClick={() => navigate(`/board/tasks/${encodeURIComponent(task.id)}`)}
                          >
                            {task.title} →
                          </button>
                          <span className="rs-muted">
                            {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {source.linkedQuestions.length > 0 && (
                  <div className="rs-linked-group">
                    <h3>Открытые вопросы</h3>
                    <ul className="rs-linked-list">
                      {source.linkedQuestions.map((q) => (
                        <li key={q.id}>
                          <button
                            type="button"
                            className="rs-link-btn"
                            onClick={() => navigate('/followup')}
                          >
                            {q.text} →
                          </button>
                          <span className="rs-muted">
                            {q.status === 'open' ? 'Открыт' : 'Закрыт'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rs-row-actions">
                  <button
                    type="button"
                    className="rs-btn rs-btn-alt"
                    onClick={() =>
                      navigate(`/protocols/${encodeURIComponent(source.meeting.runId)}`)
                    }
                  >
                    Открыть протокол →
                  </button>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </section>
  )
}
