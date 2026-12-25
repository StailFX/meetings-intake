import type { ApiServices, SourceListItem, SourcePayload } from '../../../apiClient'
import { isRevocationStatus } from './format'
import type { SegmentLinkCountsMap, SourcesCache } from './types'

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

export function hasFreshMeetingsCache(
  cache: SourcesCache | undefined,
): cache is SourcesCache & { meetings: SourceListItem[] } {
  return Boolean(cache?.meetings && !cache.pending && cache.loadedAt && Date.now() - cache.loadedAt < 2000)
}

export function invalidateCacheOnError(cache: SourcesCache | undefined, detailCacheKey: string | undefined, err: unknown) {
  if (!cache) return
  cache.meetings = undefined
  cache.loadedAt = undefined
  if (isRevocationStatus(err)) cache.byMeeting?.clear()
  else if (detailCacheKey) cache.byMeeting?.delete(detailCacheKey)
}

export function deriveSegmentLinks(source: SourcePayload | null): SegmentLinkCountsMap {
  if (!source) return {}
  if (source.segmentLinks) return source.segmentLinks
  const derived: SegmentLinkCountsMap = {}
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
}

export function filterVisibleSegments(
  source: SourcePayload | null,
  segmentLinksMap: SegmentLinkCountsMap,
  localQuery: string,
  speakerFilter: string,
  onlyLinked: boolean,
) {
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
      if (needle && !`${seg.speaker ?? ''} ${seg.text}`.toLocaleLowerCase('ru').includes(needle)) return false
      return true
    })
}

export function scrollSegmentIntoView(active: HTMLElement) {
  const stickyRaw = getComputedStyle(active).getPropertyValue('--replica-sticky-height').trim()
  const stickyHeight = Number.parseFloat(stickyRaw)
  const inset = (Number.isFinite(stickyHeight) && stickyHeight >= 0 ? stickyHeight : 0) + 12
  const target = active.querySelector('mark') ?? active
  const { top, bottom, height } = target.getBoundingClientRect()
  if (top >= inset && bottom <= window.innerHeight - 12) return
  const freeSpace = window.innerHeight - inset - 12 - height
  window.scrollBy({
    top: top - inset - Math.max(0, freeSpace / 2),
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}
