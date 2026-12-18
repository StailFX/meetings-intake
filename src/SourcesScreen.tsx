import { ActionPill, Button, ButtonBase, DatePicker, Dialog, SearchField, Select, TextArea, TextField } from '@replica/ui'
import styled from '@emotion/styled'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { newRequestId, type ApiServices, type SourceListItem, type SourcePayload, type SourceSearchResult } from './apiClient'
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
  .rs-search-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }
  .rs-search-bar > *:first-of-type { flex: 1 1 260px; min-width: 0; }
  .rs-filter-pill {
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    padding: 7px 12px;
    border-radius: 999px;
    border: 1px solid #d1ddd0;
    background: #ffffff;
    color: #294139;
    cursor: pointer;
    white-space: nowrap;
  }
  .rs-filter-pill[aria-pressed='true'] {
    background: #13463c;
    border-color: #13463c;
    color: #f6faf6;
  }
  .rs-filter-pill:focus-visible { outline: 2px solid #2b7548; outline-offset: 2px; }
  .rs-seg-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }
  .rs-seg-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    background: #eaf4e6;
    color: #1b5737;
    border: 1px solid #c9e1bf;
  }
  .rs-seg-badge[data-kind='question'] {
    background: #fff5e8;
    color: #874709;
    border-color: #f1d4aa;
  }
  .rs-seg-badge[data-kind='decision'] {
    background: #eef3f7;
    color: #264860;
    border-color: #cbdbe7;
  }
  .rs-seg-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px dashed rgba(16, 63, 54, 0.1);
  }
  .rs-search-results {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 12px;
  }
  .rs-search-hit {
    background: #ffffff;
    border: 1px solid rgba(16, 63, 54, 0.12);
    border-radius: 14px;
    padding: 16px 18px;
    display: grid;
    gap: 8px;
  }
  .rs-search-hit-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 13px;
  }
  .rs-decision-item {
    padding: 10px 12px;
    border-radius: 10px;
    background: #f6f9f4;
    border: 1px solid #dfe9dd;
    font-size: 13.5px;
    line-height: 1.45;
    color: #1c3a32;
  }
  .rs-form-stack {
    display: grid;
    gap: 12px;
  }
  .rs-form-actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
  }
  .rs-quote-preview {
    margin: 0;
    padding: 10px 12px;
    border-radius: 10px;
    background: #f5f8f4;
    border-left: 3px solid #2b7548;
    font-size: 13px;
    color: #2d453c;
  }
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
  canContribute,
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
  canContribute?: boolean
  followupEnabled: boolean
  meetingId?: string
  segmentId?: string
  search?: string
  services: ApiServices
  navigate: (path: string) => void
  cache?: SourcesCache
}) {
  const canCreate = canContribute ?? writable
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
  const [notice, setNotice] = useState('')
  const [globalQuery, setGlobalQuery] = useState('')
  const [globalHits, setGlobalHits] = useState<SourceSearchResult[] | null>(null)
  const [searchingGlobal, setSearchingGlobal] = useState(false)
  const [localQuery, setLocalQuery] = useState('')
  const [speakerFilter, setSpeakerFilter] = useState('')
  const [onlyLinked, setOnlyLinked] = useState(false)
  const [taskModalSeg, setTaskModalSeg] = useState<{ id: string; text: string; speaker?: string | null } | null>(null)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskAssignee, setTaskAssignee] = useState('')
  const [taskDueDate, setTaskDueDate] = useState<string | null>(null)
  const [questionModalSeg, setQuestionModalSeg] = useState<{ id: string; text: string } | null>(null)
  const [questionText, setQuestionText] = useState('')
  const [savingAction, setSavingAction] = useState(false)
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
    const refresh = () => {
      if (cache) {
        cache.loadedAt = undefined
        cache.byMeeting?.clear()
      }
      void load(true, false)
    }
    const unsubRun = services.subscribe('run', refresh)
    const unsubTask = services.subscribe('task', refresh)
    const unsubQuestion = services.subscribe('question', refresh)
    return () => { generation.current++; unsubRun(); unsubTask(); unsubQuestion() }
  }, [cache, load, services])

  useEffect(() => {
    if (meetingId) return
    const trimmed = globalQuery.trim()
    if (!trimmed) {
      setGlobalHits(null)
      setSearchingGlobal(false)
      return
    }
    let cancelled = false
    setSearchingGlobal(true)
    const timer = window.setTimeout(() => {
      void services
        .searchSources(trimmed)
        .then((hits) => {
          if (!cancelled) {
            setGlobalHits(hits)
            setSearchingGlobal(false)
          }
        })
        .catch(() => {
          if (!cancelled) {
            setGlobalHits([])
            setSearchingGlobal(false)
          }
        })
    }, 240)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [globalQuery, meetingId, services])

  const segmentLinksMap = useMemo(() => {
    if (!source) return {}
    if (source.segmentLinks) return source.segmentLinks
    const derived: Record<string, { tasks: number; questions: number; decisions: number }> = {}
    for (const t of source.linkedTasks) {
      const sid = t.source?.segmentId
      if (!sid) continue
      derived[sid] ??= { tasks: 0, questions: 0, decisions: 0 }
      derived[sid].tasks += 1
    }
    for (const q of source.linkedQuestions) {
      const sid = q.source?.segmentId
      if (!sid) continue
      derived[sid] ??= { tasks: 0, questions: 0, decisions: 0 }
      derived[sid].questions += 1
    }
    for (const d of source.linkedDecisions ?? []) {
      if (!d.segmentId) continue
      derived[d.segmentId] ??= { tasks: 0, questions: 0, decisions: 0 }
      derived[d.segmentId].decisions += 1
    }
    return derived
  }, [source])

  const speakerOptions = useMemo(() => {
    if (!source) return []
    const names = new Set<string>()
    for (const seg of source.segments) {
      if (seg.speaker?.trim()) names.add(seg.speaker.trim())
    }
    return [...names]
  }, [source])

  const visibleSegments = useMemo(() => {
    if (!source) return []
    const needle = localQuery.trim().toLocaleLowerCase('ru')
    return source.segments
      .map((seg, idx) => ({ seg, idx }))
      .filter(({ seg }) => {
        if (speakerFilter && (seg.speaker?.trim() || '') !== speakerFilter) return false
        if (onlyLinked) {
          const counts = segmentLinksMap[seg.id]
          if (!counts || counts.tasks + counts.questions + counts.decisions === 0) return false
        }
        if (needle) {
          const hay = `${seg.speaker ?? ''} ${seg.text}`.toLocaleLowerCase('ru')
          if (!hay.includes(needle)) return false
        }
        return true
      })
  }, [localQuery, onlyLinked, segmentLinksMap, source, speakerFilter])

  async function copySegmentLink(segId: string) {
    if (!source) return
    const path = `/sources/${encodeURIComponent(source.meeting.id)}/segments/${encodeURIComponent(segId)}`
    const full = new URL(routeHref(path), window.location.origin).href
    try {
      await navigator.clipboard.writeText(full)
      setNotice('Ссылка на цитату скопирована.')
    } catch {
      setError('Не удалось скопировать ссылку в буфер обмена.')
    }
  }

  async function submitTaskFromSegment(event: React.FormEvent) {
    event.preventDefault()
    if (!source || !taskModalSeg || savingAction || !taskTitle.trim()) return
    setSavingAction(true)
    setError('')
    try {
      await services.createTask({
        requestId: newRequestId(),
        title: taskTitle.trim(),
        assignee: taskAssignee.trim() || null,
        dueDate: taskDueDate || null,
        meetingId: source.meeting.id,
        meetingTitle: source.meeting.title,
        segmentId: taskModalSeg.id,
        quote: taskModalSeg.text,
      })
      setTaskModalSeg(null)
      setTaskTitle('')
      setTaskAssignee('')
      setTaskDueDate(null)
      setNotice('Поручение создано и привязано к реплике.')
      if (cache) cache.byMeeting?.clear()
      await load(true, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать поручение.')
    } finally {
      setSavingAction(false)
    }
  }

  async function submitQuestionFromSegment(event: React.FormEvent) {
    event.preventDefault()
    if (!source || !questionModalSeg || savingAction || !questionText.trim()) return
    setSavingAction(true)
    setError('')
    try {
      await services.createQuestion({
        requestId: newRequestId(),
        meetingId: source.meeting.id,
        meetingTitle: source.meeting.title,
        segmentId: questionModalSeg.id,
        quote: questionModalSeg.text,
        text: questionText.trim(),
      })
      setQuestionModalSeg(null)
      setQuestionText('')
      setNotice('Открытый вопрос добавлен в сводку.')
      if (cache) cache.byMeeting?.clear()
      await load(true, false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось добавить вопрос.')
    } finally {
      setSavingAction(false)
    }
  }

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
          <div className="rs-search-bar">
            <SearchField
              label="Поиск по всем расшифровкам"
              hideLabel
              placeholder="Поиск фразы или спикера по всем расшифровкам…"
              value={globalQuery}
              onValueChange={setGlobalQuery}
            />
          </div>
        )}

        {globalQuery.trim() ? (
          searchingGlobal ? (
            <div className="rs-card" role="status">Ищем по расшифровкам…</div>
          ) : globalHits && globalHits.length > 0 ? (
            <ul className="rs-search-results" aria-label="Результаты поиска по расшифровкам">
              {globalHits.map((hit) => (
                <li key={`${hit.meetingId}:${hit.segmentId}`} className="rs-search-hit">
                  <div className="rs-search-hit-head">
                    <strong>{hit.meetingTitle}</strong>
                    <span className="rs-muted rs-num">{formatDate(hit.meetingDate)}</span>
                  </div>
                  <p className="rs-segment-text" style={{ margin: 0 }}>
                    {hit.speaker && <strong>{hit.speaker}: </strong>}
                    {hit.text}
                  </p>
                  <div>
                    <ActionPill
                      {...link(`/sources/${encodeURIComponent(hit.meetingId)}/segments/${encodeURIComponent(hit.segmentId)}`)}
                      trailing={<Chevron />}
                    >
                      К реплике
                    </ActionPill>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rs-card rs-empty-box">
              <p className="rs-muted">По запросу «{globalQuery.trim()}» реплик не найдено.</p>
            </div>
          )
        ) : meetings && meetings.length > 0 && (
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

          {notice && (
            <div className="rs-card" role="status" style={{ marginBottom: 16, padding: '12px 16px', background: '#eff7e8', borderColor: '#cce3be', color: '#173c2b' }}>
              {notice}
            </div>
          )}

          <div className="rs-source-layout">
            <section className="rs-card" aria-label="Транскрипт встречи">
              <div className="rs-box-head">
                <h2>Транскрипт</h2>
                <span className="rs-count rs-num">{pluralizeRu(visibleSegments.length, 'реплика', 'реплики', 'реплик')}</span>
              </div>
              {source.segments.length > 0 && (
                <div className="rs-search-bar" style={{ marginTop: 10 }}>
                  <SearchField
                    label="Поиск в этой расшифровке"
                    hideLabel
                    placeholder="Поиск по тексту реплик…"
                    value={localQuery}
                    onValueChange={setLocalQuery}
                  />
                  {speakerOptions.length > 0 && (
                    <Select
                      aria-label="Спикер"
                      size="sm"
                      value={speakerFilter}
                      onChange={setSpeakerFilter}
                      options={[
                        { value: '', label: 'Все спикеры' },
                        ...speakerOptions.map((name) => ({ value: name, label: name })),
                      ]}
                    />
                  )}
                  <ButtonBase
                    type="button"
                    className="rs-filter-pill"
                    aria-pressed={onlyLinked}
                    onClick={() => setOnlyLinked((v) => !v)}
                  >
                    Только со связями
                  </ButtonBase>
                </div>
              )}
              {visibleSegments.length === 0 && (
                <p className="rs-muted">По выбранному фильтру реплик не найдено.</p>
              )}
              <ol className="rs-segments" data-long={!segmentId && source.segments.length > 100 ? "" : undefined}>
                {visibleSegments.map(({ seg, idx }) => {
                  const isSelected = seg.id === source.segmentId
                  const counts = segmentLinksMap[seg.id]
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
                        {counts && counts.tasks + counts.questions + counts.decisions > 0 && (
                          <div className="rs-seg-badges">
                            {counts.tasks > 0 && (
                              <span className="rs-seg-badge" data-kind="task">
                                {pluralizeRu(counts.tasks, 'поручение', 'поручения', 'поручений')}
                              </span>
                            )}
                            {counts.questions > 0 && (
                              <span className="rs-seg-badge" data-kind="question">
                                {pluralizeRu(counts.questions, 'вопрос', 'вопроса', 'вопросов')}
                              </span>
                            )}
                            {counts.decisions > 0 && (
                              <span className="rs-seg-badge" data-kind="decision">
                                {pluralizeRu(counts.decisions, 'решение', 'решения', 'решений')}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="rs-seg-tools">
                          {canCreate && (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setTaskModalSeg({ id: seg.id, text: seg.text, speaker: seg.speaker })
                                  setTaskTitle('')
                                  setTaskAssignee(seg.speaker || '')
                                  setTaskDueDate(null)
                                }}
                              >
                                + Поручение
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setQuestionModalSeg({ id: seg.id, text: seg.text })
                                  setQuestionText('')
                                }}
                              >
                                + Вопрос
                              </Button>
                            </>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void copySegmentLink(seg.id)}
                          >
                            Скопировать ссылку
                          </Button>
                        </div>
                      </SourceSegmentArticle>
                    </li>
                  )
                })}
              </ol>
            </section>

            <aside className="rs-source-aside">
              <section className="rs-card">
                <h2>{source.segmentId ? 'Связано с репликой' : 'Связано со встречей'}</h2>
                {source.linkedTasks.length === 0 && source.linkedQuestions.length === 0 && (source.linkedDecisions?.length ?? 0) === 0 && (
                  <p className="rs-muted">
                    {source.segmentId ? 'К этой реплике пока нет поручений, решений или вопросов.' : 'У этой встречи пока нет поручений, решений или вопросов.'}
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

                {(source.linkedDecisions?.length ?? 0) > 0 && (
                  <div className="rs-linked-group">
                    <h3>Решения</h3>
                    <ul className="rs-linked-list" style={{ display: 'grid', gap: 8 }}>
                      {source.linkedDecisions!.map((decision) => (
                        <li key={decision.id} className="rs-decision-item">
                          {decision.text}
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
                          <a
                            className="rs-related"
                            {...(followupEnabled
                              ? link(q.status === 'open' ? `/followup?questionId=${encodeURIComponent(q.id)}` : '/followup')
                              : {})}
                          >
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
          {taskModalSeg && (
            <Dialog
              open
              onClose={() => { if (!savingAction) setTaskModalSeg(null) }}
              title="Создать поручение из реплики"
            >
              <form className="rs-form-stack" onSubmit={(e) => void submitTaskFromSegment(e)}>
                <blockquote className="rs-quote-preview">«{taskModalSeg.text}»</blockquote>
                <TextField
                  label="Формулировка поручения"
                  required
                  disabled={savingAction}
                  value={taskTitle}
                  placeholder="Например, подготовить обновлённую смету"
                  onValueChange={setTaskTitle}
                />
                {source.meeting.participants.length > 0 ? (
                  <Select
                    label="Исполнитель"
                    disabled={savingAction}
                    value={taskAssignee}
                    onChange={setTaskAssignee}
                    options={[
                      { value: '', label: 'Без исполнителя' },
                      ...source.meeting.participants.map((p) => ({ value: p, label: p })),
                    ]}
                  />
                ) : (
                  <TextField
                    label="Исполнитель"
                    disabled={savingAction}
                    value={taskAssignee}
                    placeholder="Имя исполнителя (необязательно)"
                    onValueChange={setTaskAssignee}
                  />
                )}
                <DatePicker
                  label="Срок"
                  disabled={savingAction}
                  value={taskDueDate}
                  onChange={setTaskDueDate}
                  clearable
                />
                <div className="rs-form-actions">
                  <Button type="button" variant="secondary" disabled={savingAction} onClick={() => setTaskModalSeg(null)}>
                    Отмена
                  </Button>
                  <Button type="submit" variant="primary" loading={savingAction} disabled={!taskTitle.trim()}>
                    Создать поручение
                  </Button>
                </div>
              </form>
            </Dialog>
          )}
          {questionModalSeg && (
            <Dialog
              open
              onClose={() => { if (!savingAction) setQuestionModalSeg(null) }}
              title="Добавить открытый вопрос из реплики"
            >
              <form className="rs-form-stack" onSubmit={(e) => void submitQuestionFromSegment(e)}>
                <blockquote className="rs-quote-preview">«{questionModalSeg.text}»</blockquote>
                <TextArea
                  label="Формулировка вопроса"
                  required
                  disabled={savingAction}
                  minRows={2}
                  maxRows={5}
                  autosize
                  value={questionText}
                  placeholder="Что нужно уточнить на следующей встрече?"
                  onValueChange={setQuestionText}
                />
                <div className="rs-form-actions">
                  <Button type="button" variant="secondary" disabled={savingAction} onClick={() => setQuestionModalSeg(null)}>
                    Отмена
                  </Button>
                  <Button type="submit" variant="primary" loading={savingAction} disabled={!questionText.trim()}>
                    Добавить вопрос
                  </Button>
                </div>
              </form>
            </Dialog>
          )}
        </>
      )}
    </SourcesSurface>
  )
}
