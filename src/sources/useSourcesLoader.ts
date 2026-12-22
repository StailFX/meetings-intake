import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApiServices, SourceListItem, SourcePayload } from '../apiClient'
import { routeHref } from '../releaseRuntime'
import { verifyEvidence } from '../sourceEvidence'
import { isRevocationStatus, scrollSegmentIntoView, sourcePositionKey } from './sourceFormat'
import type { SourcesCache } from './types'

type LoaderParams = {
  meetingId?: string
  segmentId?: string
  search: string
  services: ApiServices
  cache?: SourcesCache
}

export function useSourcesLoader({ meetingId, segmentId, search, services, cache }: LoaderParams) {
  const hadInitialMeetings = useRef(Boolean(!meetingId && cache?.meetings)).current
  const detailCacheKey = meetingId ? `${meetingId}:${segmentId ?? ''}` : undefined
  const [meetings, setMeetings] = useState<SourceListItem[] | null>(() => (!meetingId ? cache?.meetings ?? null : null))
  const [sourcePayload, setSourcePayload] = useState<SourcePayload | null>(() => (detailCacheKey ? cache?.byMeeting?.get(detailCacheKey) ?? null : null))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const activeRef = useRef<HTMLElement>(null)
  const mountedRef = useRef(true)
  const generation = useRef(0)
  const positioned = useRef<string>()

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const positionKey = sourcePositionKey(meetingId, segmentId, search)
  const evidence = sourcePayload && meetingId ? verifyEvidence(sourcePayload, meetingId, segmentId, search) : {}
  const source = sourcePayload && !evidence.error ? sourcePayload : null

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
      setMeetings(cache.meetings)
      return
    }
    const current = ++generation.current
    try {
      if (meetingId) {
        const hasCachedDetail = Boolean(detailCacheKey && cache?.byMeeting?.has(detailCacheKey))
        if (!background && !hasCachedDetail) setSourcePayload(null)
        const nextPayload = await services.getSource(meetingId, segmentId ?? null)
        if (generation.current === current) {
          if (cache && detailCacheKey) {
            cache.byMeeting ??= new Map()
            cache.byMeeting.set(detailCacheKey, nextPayload)
          }
          setSourcePayload(nextPayload)
        }
      } else {
        setSourcePayload(null)
        const list = usePrewarmed && !background && cache?.pending
          ? await cache.pending
          : await services.listSourceMeetings().then((rows) => {
              if (cache) {
                cache.meetings = rows
                cache.loadedAt = Date.now()
              }
              return rows
            })
        if (generation.current === current) setMeetings(list)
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
        setSourcePayload(null)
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
    if (!positionKey) {
      positioned.current = undefined
      return
    }
    const active = activeRef.current
    if (!source || !active || positioned.current === positionKey) return
    positioned.current = positionKey
    scrollSegmentIntoView(active)
  }, [positionKey, source])

  async function copySegmentLink(segId: string) {
    if (!source) return
    const path = `/sources/${encodeURIComponent(source.meeting.id)}/segments/${encodeURIComponent(segId)}`
    const full = new URL(routeHref(path), window.location.origin).href
    try {
      await navigator.clipboard.writeText(full)
      if (mountedRef.current) setNotice('Ссылка на цитату скопирована.')
    } catch {
      if (mountedRef.current) setError('Не удалось скопировать ссылку в буфер обмена.')
    }
  }

  return {
    hadInitialMeetings,
    meetings,
    source,
    evidence,
    error,
    notice,
    setNotice,
    activeRef,
    load,
    copySegmentLink,
  }
}
