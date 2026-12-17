import { ActionPill, Button, ButtonBase } from '@replica/ui'
import styled from '@emotion/styled'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import type { ApiServices, SourceListItem, SourcePayload } from './apiClient'
import { routeHref } from './releaseRuntime'
import { formatTime, uniqueQuoteRange, verifyEvidence, type QuoteRange } from './sourceEvidence'
import { resolveTheme, shimmerKeyframes, viewEnterKeyframes, waveBreatheKeyframes } from './theme'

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

const returnLabels = {
  followup: 'сводке',
  board: 'доске',
  protocols: 'протоколу',
  meetings: 'встречам',
  agendas: 'повестке',
}

function readReturnRoute(search: string) {
  const value = new URLSearchParams(search).get('returnTo')
  if (!value || !/^\/[a-z]+(?:[/?]|$)/.test(value)) return
  const url = new URL(value, window.location.origin)
  const section = url.pathname.split('/')[1]
  if (url.origin !== window.location.origin || !Object.hasOwn(returnLabels, section)) return
  return { path: url.pathname + url.search, label: returnLabels[section as keyof typeof returnLabels] }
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
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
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
  .rs-meeting-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    gap: 20px;
    @media (prefers-reduced-motion: no-preference) {
      &[data-animate] {
        animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
      }
    }
  }
  .rs-linked-group { padding-top: 16px; margin-top: 16px; }
  .rs-linked-list li { padding: 0; gap: 0; }
  .rs-linked-list li:hover { transform: none; }
  .rs-related {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    align-items: center;
    border-radius: 11px;
    padding: 12px 14px;
    color: var(--rs-pine);
    text-decoration: none;
    font-size: 14px;
  }
  .rs-related .rs-muted { grid-column: 1; font-size: 13px; }
  .rs-related svg { grid-area: 1 / 2 / 3 / 3; }
  /* On direct links the quote needs exact offsets before the first scroll. */
  .rs-segments[data-long] > li {
    content-visibility: auto;
    contain-intrinsic-block-size: auto 120px;
    @media (max-width: 600px) { contain-intrinsic-block-size: auto 190px; }
  }
  .rs-segment-head strong { overflow-wrap: anywhere; }
  .rs-segment-head .rs-seg-focus {
    min-height: 36px;
    padding: 6px 12px;
    margin-left: auto;
    font-size: 13px;
  }
  .rs-seg-focus svg { display: block; }
  .rs-related:focus-visible {
    outline: 3px solid var(--rs-pine);
    outline-offset: 2px;
  }
  .rs-back-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 16px;
    margin: 0 0 16px;
  }
  .rs-back-row .rs-link-btn { min-height: 44px; }
  .rs-back-row a { min-height: 44px; }
  @media (max-width: 600px) {
    .rs-meeting-grid { gap: 16px; }
    .rs-pagehead > button { width: 100%; }
    .rs-segment-head .rs-seg-focus { min-height: 44px; }
    .rs-segment-head .rs-pill-lime { min-height: 44px; }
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

  @media (max-width: 600px) {
    padding: 16px;
  }

  .rs-row-actions {
    margin-top: auto;
    padding-top: 20px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .rs-row-actions button {
    flex: 1 1 max-content;
    min-height: 44px;
    max-width: 100%;
    padding-inline: 10px;
    font-size: 13px;
  }
`

const SourceSegmentArticle = styled.article<{ $active?: boolean }>`
  padding: 16px;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.lg};
  border: 1px solid ${({ $active }) => ($active ? '#a9cc84' : 'rgba(16, 63, 54, 0.08)')};
  background: ${({ $active }) =>
    $active ? 'linear-gradient(135deg, #eef6e1 0%, #f5faec 100%)' : '#fbfcf9'};
  box-shadow: ${({ $active }) =>
    $active ? '0 4px 14px -8px rgba(16, 63, 54, 0.22)' : 'none'};
  ${({ $active }) =>
    !$active &&
    `
    content-visibility: auto;
    contain-intrinsic-size: auto 92px;
  `}
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;

  &:focus-within {
    content-visibility: visible;
  }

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

function Chevron() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

export function isRevocationStatus(err: unknown): boolean {
  const status = typeof err === 'object' && err !== null && 'status' in err
    ? Number((err as { status?: unknown }).status)
    : Number.NaN
  return status === 401 || status === 403 || status === 404 || status === 410
}

export function sourcePositionKey(meetingId?: string, segmentId?: string, search?: string): string | undefined {
  return segmentId ? `${meetingId ?? ''}:${segmentId}:${search ?? ''}` : undefined
}

export type SourcesCache = {
  meetings?: SourceListItem[]
  loadedAt?: number
  pending?: Promise<SourceListItem[]>
  byMeeting?: Map<string, SourcePayload>
}

export function prewarmSources(cache: SourcesCache, services: ApiServices): Promise<SourceListItem[]> {
  if (cache.pending) return cache.pending
  const promise = services
    .listSourceMeetings()
    .then((list) => {
      cache.meetings = list
      cache.loadedAt = Date.now()
      return list
    })
    .finally(() => {
      if (cache.pending === promise) cache.pending = undefined
    })
  cache.pending = promise
  void promise.catch(() => {})
  return promise
}

export function SourcesScreen({
  listPath,
  writable,
  followupEnabled,
  meetingId,
  segmentId,
  search = window.location.search,
  services,
  navigate,
  cache,
}: {
  listPath: '/meetings' | '/sources'
  writable: boolean
  followupEnabled: boolean
  meetingId?: string
  segmentId?: string
  search?: string
  services: ApiServices
  navigate: (path: string) => void
  cache?: SourcesCache
}) {
  const returnTo = readReturnRoute(search)

  function link(path: string) {
    const target = new URL(path, window.location.origin)
    if (returnTo && target.pathname.startsWith('/sources/')) {
      target.searchParams.set('returnTo', returnTo.path)
    }
    const href = target.pathname + target.search
    return {
      href: routeHref(href),
      onClick(event: MouseEvent<HTMLAnchorElement>) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        navigate(href)
      },
    }
  }

  const hadInitialMeetings = useRef(Boolean(!meetingId && cache?.meetings)).current
  const detailCacheKey = meetingId ? `${meetingId}:${segmentId ?? ''}` : undefined
  const [meetings, setMeetings] = useState<SourceListItem[] | null>(() => (!meetingId ? cache?.meetings ?? null : null))
  const [payload, setSource] = useState<SourcePayload | null>(() => (detailCacheKey ? cache?.byMeeting?.get(detailCacheKey) ?? null : null))
  const [error, setError] = useState('')
  const activeRef = useRef<HTMLElement>(null)

  const generation = useRef(0)
  const positioned = useRef<string>()
  const positionKey = sourcePositionKey(meetingId, segmentId, search)
  const evidence = payload && meetingId ? verifyEvidence(payload, meetingId, segmentId, search) : {}
  const source = payload && !evidence.error ? payload : null
  const load = useCallback(async (background = false, usePrewarmed = false) => {
    setError('')
    if (
      !meetingId &&
      !background &&
      usePrewarmed &&
      cache?.meetings &&
      !cache.pending &&
      cache.loadedAt &&
      Date.now() - cache.loadedAt < 2000
    ) {
      return
    }
    const current = ++generation.current
    try {
      if (meetingId) {
        const hasCachedDetail = Boolean(detailCacheKey && cache?.byMeeting?.has(detailCacheKey))
        if (!background && !hasCachedDetail) setSource(null)
        const nextPayload = await services.getSource(meetingId, segmentId ?? null)
        if (generation.current === current) {
          if (cache && detailCacheKey) {
            cache.byMeeting ??= new Map()
            cache.byMeeting.set(detailCacheKey, nextPayload)
          }
          setSource(nextPayload)
        }
      } else {
        setSource(null)
        const list = usePrewarmed && !background && cache?.pending
          ? await cache.pending
          : await services.listSourceMeetings().then((rows) => {
              if (cache) {
                cache.meetings = rows
                cache.loadedAt = Date.now()
              }
              return rows
            })
        if (generation.current === current) {
          setMeetings(list)
        }
      }
    } catch (err) {
      if (generation.current !== current) return
      if (!background || isRevocationStatus(err)) {
        if (cache) {
          cache.meetings = undefined
          cache.loadedAt = undefined
          if (isRevocationStatus(err)) cache.byMeeting?.clear()
          else if (detailCacheKey) cache.byMeeting?.delete(detailCacheKey)
        }
        setSource(null)
        setMeetings(null)
        positioned.current = undefined
      }
      setError(err instanceof Error ? err.message : 'Не удалось загрузить исходные реплики.')
    }
  }, [cache, detailCacheKey, meetingId, segmentId, services])

  useEffect(() => {
    void load(false, true)
    const unsub = services.subscribe('run', () => {
      if (cache) {
        cache.loadedAt = undefined
        cache.byMeeting?.clear()
      }
      void load(true, false)
    })
    return () => { generation.current++; unsub() }
  }, [cache, load, services])

  useEffect(() => {
    if (!positionKey) {
      positioned.current = undefined
      return
    }
    const active = activeRef.current
    if (!source || !active || positioned.current === positionKey) return
    positioned.current = positionKey
    const header = active.closest('.rs-shell')?.querySelector(
      window.matchMedia('(max-width: 900px)').matches ? '.rs-side' : '.rs-top',
    )
    const inset = (header?.getBoundingClientRect().bottom ?? 0) + 12
    const target = active.querySelector('mark') ?? active
    const { top, bottom, height } = target.getBoundingClientRect()
    if (top >= inset && bottom <= window.innerHeight - 12) return
    const freeSpace = window.innerHeight - inset - 12 - height
    window.scrollBy({
      top: top - inset - Math.max(0, freeSpace / 2),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }, [positionKey, source])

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
          {writable && (
            <Button type="button" onClick={() => navigate('/protocols')}>
              Новый разбор
            </Button>
          )}
        </header>

        {error && (
          <div className="rs-card rs-error" role="alert">
            <p>{error}</p>
            <Button type="button" variant="secondary" onClick={() => void load(Boolean(meetings))}>
              Повторить
            </Button>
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
              Здесь появятся реплики из встреч после разбора расшифровки.
            </p>
            {writable && (
              <div className="rs-row-actions">
                <Button type="button" onClick={() => navigate('/protocols')}>
                  Перейти к протоколу
                </Button>
              </div>
            )}
          </div>
        )}

        {meetings && meetings.length > 0 && (
          <ul className="rs-meeting-grid" data-animate={!hadInitialMeetings ? '' : undefined}>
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
                  <Button
                    type="button"
                    onClick={() => navigate(`${listPath}/${encodeURIComponent(meeting.id)}`)}
                  >
                    Открыть транскрипт
                  </Button>
                  {(meeting.runId || writable) && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => navigate(meeting.runId ? `/protocols/${encodeURIComponent(meeting.runId)}` : `/meetings/${encodeURIComponent(meeting.id)}`)}
                    >
                      {meeting.runId ? 'К протоколу →' : 'Открыть встречу →'}
                    </Button>
                  )}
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
        {returnTo && (
          <ActionPill {...link(returnTo.path)}>← Вернуться к {returnTo.label}</ActionPill>
        )}
        <ButtonBase type="button" className="rs-link-btn" onClick={() => navigate(listPath)}>
          {returnTo ? 'Все встречи' : '← Все встречи'}
        </ButtonBase>
      </div>

      {(error || evidence.error) && (
        <div className="rs-card rs-error" role="alert">
          <h2>{source && !evidence.error ? 'Не удалось обновить реплики' : 'Реплика недоступна'}</h2>
          <p>{error || evidence.error}</p>
          <div className="rs-row-actions">
            {(!source || evidence.error) && (
              <Button type="button" variant="secondary" onClick={() => navigate(listPath)}>
                К списку встреч
              </Button>
            )}
            <Button type="button" onClick={() => void load(Boolean(source && !evidence.error))}>
              Повторить
            </Button>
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
          <span className="rs-sr-only">Загружаем реплики встречи…</span>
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
              <ol className="rs-segments" data-long={!segmentId && source.segments.length > 100 ? "" : undefined}>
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
                            <ActionPill
                              className="rs-seg-focus"
                              aria-label={`Открыть реплику ${idx + 1}`}
                              {...link(`/sources/${encodeURIComponent(source.meeting.id)}/segments/${encodeURIComponent(seg.id)}`)}
                              trailing={<Chevron />}
                            >
                              Открыть реплику
                            </ActionPill>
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
                    {source.segmentId ? 'К этой реплике пока нет поручений или вопросов.' : 'У этой встречи пока нет поручений или вопросов.'}
                  </p>
                )}

                {source.linkedTasks.length > 0 && (
                  <div className="rs-linked-group">
                    <h3>Поручения</h3>
                    <ul className="rs-linked-list">
                      {source.linkedTasks.map((task) => (
                        <li key={task.id}>
                          <a className="rs-related" {...link(`/board/tasks/${encodeURIComponent(task.id)}`)}>
                            <strong>{task.title}</strong>
                            <span className="rs-muted">
                              {task.assignee || 'Без исполнителя'} · {formatDate(task.dueDate)}
                            </span>
                            <Chevron />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {source.linkedQuestions.length > 0 && (
                  <div className="rs-linked-group">
                    <h3>Вопросы</h3>
                    <ul className="rs-linked-list">
                      {source.linkedQuestions.map((q) => (
                        <li key={q.id}>
                          <a className="rs-related" {...(followupEnabled ? link('/followup') : {})}>
                            <strong>{q.text}</strong>
                            <span className="rs-muted">{q.status === 'open' ? 'Открыт' : 'Закрыт'}</span>
                            {followupEnabled && <Chevron />}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(source.meeting.runId || writable) && (
                  <div className="rs-row-actions">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        navigate(source.meeting.runId ? `/protocols/${encodeURIComponent(source.meeting.runId)}` : `/meetings/${encodeURIComponent(source.meeting.id)}`)
                      }
                    >
                      {source.meeting.runId ? 'Открыть протокол →' : 'Открыть встречу →'}
                    </Button>
                  </div>
                )}
              </section>
            </aside>
          </div>
        </>
      )}
    </SourcesSurface>
  )
}
