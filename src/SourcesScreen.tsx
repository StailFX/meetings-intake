import styled from '@emotion/styled'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiServices, SourceListItem, SourcePayload } from './apiClient'
import { routeHref } from './releaseRuntime'
import { formatTime, uniqueQuoteRange, verifyEvidence, type QuoteRange } from './sourceEvidence'
import { resolveTheme, shimmerKeyframes, waveBreatheKeyframes } from './theme'

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

function formatDate(date?: string | null) {
  if (!date) return 'Дата не указана'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim())
  if (!match) return date.split('-').reverse().join('.')
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return date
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

function renderHighlighted(text: string, range?: QuoteRange) {
  if (!range) return text
  const [start, end] = range
  return <>{text.slice(0, start)}<mark className="rs-mark">{text.slice(start, end)}</mark>{text.slice(end)}</>
}

export const SourcesSurface = styled.section`
  min-width: 0;

  h1 {
    margin: 0;
    font-size: clamp(30px, 4vw, 44px);
    line-height: 1.12;
    letter-spacing: -0.045em;
  }

  h2 {
    margin: 0 0 12px;
    font-size: 20px;
    line-height: 1.25;
    letter-spacing: -0.03em;
  }

  h3 {
    margin: 0 0 8px;
    font-size: 14.5px;
  }

  p { margin: 8px 0 0; }
  .rs-eyebrow { margin: 0 0 8px; }
  .rs-pagehead .rs-muted { font-size: 14px; }
  .rs-box-head h2, .rs-meeting-card h2 { margin: 0; }
  .rs-meeting-card .rs-muted { font-size: 13px; }
  .rs-box-head { flex-wrap: wrap; }
  .rs-meeting-top, .rs-meeting-card, .rs-source-aside { overflow-wrap: anywhere; }
  .rs-meeting-grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 20px; }
  .rs-linked-group { padding-top: 16px; margin-top: 16px; }
  .rs-linked-list li { padding: 12px 16px; gap: 4px; }
  .rs-linked-list li:hover { transform: none; }
  .rs-back-row { margin: 0 0 12px; }
  .rs-back-row .rs-link-btn { min-height: 40px; }
  @media (max-width: 600px) {
    .rs-meeting-grid { gap: 16px; }
    .rs-pagehead > button { width: 100%; }
  }
`

const SourcesHero = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.hero};
  background:
    radial-gradient(circle at 86% 24%, rgba(216, 246, 162, 0.2), transparent 52%),
    linear-gradient(135deg, #0d322b 0%, #13443a 62%, #185145 100%);
  color: #fff;
  padding: clamp(20px, 3vw, 28px) clamp(20px, 3vw, 32px);
  margin-bottom: 20px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.hero};

  h1,
  .rs-hero-meta,
  .rs-eyebrow {
    max-width: 78%;
  }

  h1 {
    font-size: clamp(24px, 3.4vw, 38px);
    color: #fff;
  }

  .rs-hero-wave i {
    animation: ${waveBreatheKeyframes} 4.2s ease-in-out infinite;
  }

  @media (max-width: 520px) {
    h1,
    .rs-hero-meta,
    .rs-eyebrow {
      max-width: 100%;
    }
    .rs-hero-wave {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rs-hero-wave i {
      animation: none !important;
    }
  }
`

const SourcesMeetingCard = styled.li`
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 24px;
  min-width: 0;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
  transition:
    border-color 0.18s ease,
    box-shadow 0.2s ease,
    transform 0.2s ${({ theme }) => resolveTheme(theme).motion.ease};

  &:hover {
    border-color: ${({ theme }) => resolveTheme(theme).borderStrong};
    box-shadow: ${({ theme }) => resolveTheme(theme).shadows.cardHover};
  }

  .rs-row-actions {
    margin-top: auto;
    padding-top: 20px;
    display: grid;
    gap: 8px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 148px), 1fr));
  }
  .rs-row-actions button { padding-inline: 8px; font-size: 13px; }
  .rs-row-actions button:only-child { grid-column: 1 / -1; }
`

const SourceSegmentArticle = styled.article<{ $active?: boolean }>`
  padding: 16px;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.lg};
  border: 1px solid ${({ $active }) => ($active ? '#a9cc84' : 'rgba(16, 63, 54, 0.08)')};
  background: ${({ $active }) =>
    $active ? 'linear-gradient(135deg, #eef6e1 0%, #f5faec 100%)' : '#fbfcf9'};
  box-shadow: ${({ $active }) =>
    $active ? '0 4px 14px -8px rgba(16, 63, 54, 0.22)' : 'none'};
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    border-color: ${({ $active }) => ($active ? '#97bf6e' : 'rgba(16, 63, 54, 0.18)')};
    background: ${({ $active }) =>
      $active ? 'linear-gradient(135deg, #eef6e1 0%, #f5faec 100%)' : '#ffffff'};
  }
`

const SourcesSkeletonCard = styled.div`
  display: grid;
  gap: 12px;
  min-height: 168px;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 24px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

const SourcesSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none !important;
  }
`

const SourcesButton = styled.button<{ $alt?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 9px 16px;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.md};
  border: 1.5px solid
    ${({ $alt, theme }) => ($alt ? '#cfd9d2' : resolveTheme(theme).pine)};
  background: ${({ $alt, theme }) => ($alt ? '#ffffff' : resolveTheme(theme).pine)};
  color: ${({ $alt, theme }) => ($alt ? resolveTheme(theme).pine : '#fff')};
  font: inherit;
  font-size: 13.5px;
  font-weight: 630;
  text-decoration: none;
  cursor: pointer;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ${({ theme }) => resolveTheme(theme).motion.ease},
    box-shadow 0.16s ease;

  &:hover:not(:disabled) {
    background: ${({ $alt, theme }) => ($alt ? '#f1f6ec' : resolveTheme(theme).pineHover)};
    border-color: ${({ $alt, theme }) => ($alt ? '#afc2b5' : resolveTheme(theme).pineHover)};
    transform: translateY(-1px);
    box-shadow: ${({ $alt }) =>
      $alt
        ? '0 4px 12px -6px rgba(16, 63, 54, 0.18)'
        : '0 6px 16px -6px rgba(16, 63, 54, 0.42)'};
  }

  &:active:not(:disabled) {
    transform: scale(0.985);
  }

  &:disabled {
    opacity: 0.55;
    cursor: wait;
  }
`

export function SourcesScreen({
  meetingId,
  segmentId,
  search = window.location.search,
  services,
  navigate,
  onSeedDemo,
  allowDemoSeed = true,
}: {
  meetingId?: string
  segmentId?: string
  search?: string
  services: ApiServices
  navigate: (path: string) => void
  onSeedDemo: () => Promise<void>
  allowDemoSeed?: boolean
}) {
  const [meetings, setMeetings] = useState<SourceListItem[] | null>(null)
  const [payload, setSource] = useState<SourcePayload | null>(null)
  const [error, setError] = useState('')
  const [seeding, setSeeding] = useState(false)
  const activeRef = useRef<HTMLElement>(null)

  const generation = useRef(0)
  const evidence = payload && meetingId ? verifyEvidence(payload, meetingId, segmentId, search) : {}
  const source = payload && !evidence.error ? payload : null
  const load = useCallback(async () => {
    const current = ++generation.current
    setError('')
    try {
      if (meetingId) {
        setSource(null)
        const payload = await services.getSource(meetingId, segmentId ?? null)
        if (generation.current === current) setSource(payload)
      } else {
        setSource(null)
        const list = await services.listSourceMeetings()
        if (generation.current === current) setMeetings(list)
      }
    } catch (err) {
      if (generation.current === current) setError(err instanceof Error ? err.message : 'Не удалось загрузить исходные реплики.')
    }
  }, [meetingId, segmentId, services])

  useEffect(() => {
    void load()
    const unsub = services.subscribe('run', () => void load())
    return () => { generation.current++; unsub() }
  }, [load, services])

  useEffect(() => {
    if (segmentId && source) {
      activeRef.current?.scrollIntoView?.({ block: 'center', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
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
      <SourcesSurface className="rs-sources" aria-label="Источники и реплики встреч">
        <header className="rs-pagehead">
          <div>
            <p className="rs-eyebrow">Реплика / Источники</p>
            <h1>Реплики встреч</h1>
            <p className="rs-muted">
              Каждое поручение и вопрос связаны с точной репликой из расшифровки.
            </p>
          </div>
          <SourcesButton type="button" className="rs-btn" onClick={() => navigate('/protocols')}>
            Новый разбор
          </SourcesButton>
        </header>

        {error && (
          <div className="rs-card rs-error" role="alert">
            <p>{error}</p>
            <SourcesButton type="button" $alt className="rs-btn rs-btn-alt" onClick={() => void load()}>
              Повторить
            </SourcesButton>
          </div>
        )}

        {!meetings && !error && (
          <div role="status" className="rs-meeting-grid" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <SourcesSkeletonCard key={i} className="rs-card rs-skel-card">
                <SourcesSkeletonBar className="rs-skeleton rs-skel-eyebrow" />
                <SourcesSkeletonBar className="rs-skeleton rs-skel-title" />
                <SourcesSkeletonBar className="rs-skeleton rs-skel-line" />
                <SourcesSkeletonBar className="rs-skeleton rs-skel-line rs-skel-short" />
              </SourcesSkeletonCard>
            ))}
            <span className="rs-sr-only">Загружаем встречи…</span>
          </div>
        )}

        {meetings && meetings.length === 0 && (
          <div className="rs-card rs-empty-box">
            <h2>Пока нет сохранённых расшифровок</h2>
            <p className="rs-muted">
              Разберите расшифровку в «Протоколе» или загрузите готовые примеры.
            </p>
            <div className="rs-row-actions">
              <SourcesButton type="button" className="rs-btn" onClick={() => navigate('/protocols')}>
                Перейти к протоколу
              </SourcesButton>
              {allowDemoSeed && (
                <SourcesButton
                  type="button"
                  $alt
                  className="rs-btn rs-btn-alt"
                  disabled={seeding}
                  onClick={() => void loadDemo()}
                >
                  {seeding ? 'Загружаем…' : 'Загрузить примеры'}
                </SourcesButton>
              )}
            </div>
          </div>
        )}

        {meetings && meetings.length > 0 && (
          <ul className="rs-meeting-grid">
            {meetings.map((meeting) => (
              <SourcesMeetingCard key={meeting.id} className="rs-card rs-meeting-card">
                <div className="rs-meeting-top">
                  <span className="rs-pill">
                    {meeting.mode === 'live' ? 'Авторазбор' : meeting.mode === 'manual' ? 'По репликам' : 'Импорт'}
                  </span>
                  <span className="rs-muted rs-num">{formatDate(meeting.meetingDate)}</span>
                </div>
                <h2>{meeting.title}</h2>
                <p className="rs-muted">
                  Участники: {meeting.participants.join(', ') || 'не указаны'}
                </p>
                <p className="rs-muted rs-num">
                  {pluralizeRu(meeting.segmentCount, 'реплика', 'реплики', 'реплик')} · Поручений: {meeting.publishedCount}/{meeting.actionCount} · Вопросов: {meeting.questionCount}
                </p>
                <div className="rs-row-actions">
                  <SourcesButton
                    type="button"
                    className="rs-btn"
                    onClick={() => navigate(`/sources/${encodeURIComponent(meeting.id)}`)}
                  >
                    Открыть транскрипт
                  </SourcesButton>
                  <SourcesButton
                    type="button"
                    $alt
                    className="rs-btn rs-btn-alt"
                    onClick={() => navigate(meeting.runId ? `/protocols/${encodeURIComponent(meeting.runId)}` : `/meetings/${encodeURIComponent(meeting.id)}`)}
                  >
                    {meeting.runId ? 'К протоколу →' : 'Открыть встречу →'}
                  </SourcesButton>
                </div>
              </SourcesMeetingCard>
            ))}
          </ul>
        )}
      </SourcesSurface>
    )
  }

  return (
    <SourcesSurface className="rs-sources" aria-label="Исходные реплики встречи">
      <div className="rs-back-row">
        <button type="button" className="rs-link-btn" onClick={() => navigate('/sources')}>
          ← Все встречи
        </button>
      </div>

      {(error || evidence.error) && (
        <div className="rs-card rs-error" role="alert">
          <h2>Реплика недоступна</h2>
          <p>{error || evidence.error}</p>
          <div className="rs-row-actions">
            <SourcesButton type="button" $alt className="rs-btn rs-btn-alt" onClick={() => navigate('/sources')}>
              К списку встреч
            </SourcesButton>
            <SourcesButton type="button" className="rs-btn" onClick={() => void load()}>
              Повторить
            </SourcesButton>
          </div>
        </div>
      )}

      {!source && !error && !evidence.error && (
        <div role="status" className="rs-card rs-loading" aria-busy="true">
          <div className="rs-skel-head">
            <SourcesSkeletonBar className="rs-skeleton rs-skel-eyebrow" />
            <SourcesSkeletonBar className="rs-skeleton rs-skel-title" />
          </div>
          <div className="rs-skel-stack">
            <SourcesSkeletonBar className="rs-skeleton rs-skel-line" />
            <SourcesSkeletonBar className="rs-skeleton rs-skel-line" />
            <SourcesSkeletonBar className="rs-skeleton rs-skel-line rs-skel-short" />
          </div>
          <p className="rs-muted rs-loading-label">Загружаем реплики встречи…</p>
        </div>
      )}

      {source && (
        <>
          <SourcesHero className="rs-hero">
            <p className="rs-eyebrow rs-eyebrow-light">Источники · {formatDate(source.meeting.meetingDate)}</p>
            <h1>{source.meeting.title}</h1>
            <p className="rs-hero-meta rs-num">
              Текстовая расшифровка · {pluralizeRu(source.segments.length, 'реплика', 'реплики', 'реплик')}
            </p>
            <div className="rs-hero-wave" aria-hidden="true">
              {[22, 42, 28, 64, 48, 82, 56, 74, 38, 60, 44, 26].map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
          </SourcesHero>

          <div className="rs-source-layout">
            <section className="rs-card" aria-label="Транскрипт встречи">
              <div className="rs-box-head">
                <h2>Транскрипт</h2>
                <span className="rs-count rs-num">{pluralizeRu(source.segments.length, 'реплика', 'реплики', 'реплик')}</span>
              </div>
              <ol className="rs-segments">
                {source.segments.map((seg, idx) => {
                  const isSelected = seg.id === source.segmentId
                  const linkedRange = isSelected && !evidence.range
                    ? [...source.linkedTasks, ...source.linkedQuestions]
                      .filter((item) => item.source?.segmentId === seg.id && item.meetingId === source.meeting.id)
                      .map((item) => uniqueQuoteRange(seg.text, item.quote)).find(Boolean)
                    : undefined
                  return (
                    <li key={seg.id}>
                      <SourceSegmentArticle
                        ref={isSelected ? activeRef : undefined}
                        $active={isSelected}
                        data-segment-id={seg.id}
                        className={`rs-segment${isSelected ? ' rs-segment-active' : ''}`}
                      >
                        <div className="rs-segment-head">
                          <span className="rs-stamp rs-num">
                            #{String(idx + 1).padStart(2, '0')}
                          </span>
                          <strong>{seg.speaker || 'Говорящий неизвестен'}</strong>
                          {seg.startMs != null && seg.endMs != null && (
                            <span className="rs-time rs-num">{formatTime(seg.startMs)}–{formatTime(seg.endMs)}</span>
                          )}
                          {isSelected ? (
                            <span className="rs-pill rs-pill-lime">Выбранная реплика</span>
                          ) : (
                            <a className="rs-link-btn rs-seg-focus"
                              href={routeHref(`/sources/${encodeURIComponent(source.meeting.id)}/segments/${encodeURIComponent(seg.id)}`)}>
                              Ссылка на реплику
                            </a>
                          )}
                        </div>
                        <p className="rs-segment-text">{renderHighlighted(seg.text, isSelected ? evidence.range ?? linkedRange : undefined)}</p>
                      </SourceSegmentArticle>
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
                  <SourcesButton
                    type="button"
                    $alt
                    className="rs-btn rs-btn-alt"
                    onClick={() =>
                      navigate(source.meeting.runId ? `/protocols/${encodeURIComponent(source.meeting.runId)}` : `/meetings/${encodeURIComponent(source.meeting.id)}`)
                    }
                  >
                    {source.meeting.runId ? 'Открыть протокол →' : 'Открыть встречу →'}
                  </SourcesButton>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}
    </SourcesSurface>
  )
}
