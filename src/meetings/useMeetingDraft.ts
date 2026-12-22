import { useCallback, useEffect, useRef, useState } from 'react'
import * as audioApi from '../audioApi'
import { sharedMeetings, type MeetingAccess, type MeetingSummary } from '../meetingApi'
import { sandbox } from '../releaseRuntime'
import { meetingErrorMessage } from './meetingFormat'
import type { MeetingDraft } from './types'

export function useMeetingDraft({
  access,
  draft,
  embedded,
}: {
  access: MeetingAccess
  draft?: MeetingDraft
  embedded?: boolean
}) {
  const isShared = access === sharedMeetings
  const loadDrafts = Boolean(embedded && isShared && !sandbox)
  const [meetings, setMeetings] = useState<MeetingSummary[] | null>(() =>
    draft?.meetings && (draft.meetingsShared === undefined || draft.meetingsShared === isShared)
      ? draft.meetings
      : null,
  )
  const [audioJobs, setAudioJobs] = useState<audioApi.JobSummary[]>([])
  const [cancellingJobIds, setCancellingJobIds] = useState<string[]>([])
  const [audioError, setAudioError] = useState('')
  const [resumeJobId, setResumeJobId] = useState<string | undefined>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [jobsTick, setJobsTick] = useState(0)
  const cancelControllers = useRef(new Map<string, AbortController>())

  const refreshAudioJobs = useCallback(() => {
    setJobsTick((n) => n + 1)
  }, [])

  useEffect(() => () => {
    for (const controller of cancelControllers.current.values()) controller.abort()
    cancelControllers.current.clear()
  }, [])

  useEffect(() => {
    if (!loadDrafts || typeof audioApi.list !== 'function') return
    const controller = new AbortController()
    void audioApi.list(controller.signal)
      .then((jobs) => { if (!controller.signal.aborted) setAudioJobs(jobs) })
      .catch(() => {})
    return () => controller.abort()
  }, [loadDrafts, jobsTick])

  useEffect(() => {
    if (!loadDrafts) return
    const hasRunning = audioJobs.some((job) => job.status === 'queued' || job.status === 'processing')
    if (!hasRunning) return
    const timer = window.setTimeout(() => setJobsTick((n) => n + 1), 3000)
    return () => window.clearTimeout(timer)
  }, [loadDrafts, audioJobs])

  async function cancelAudioDraft(jobId: string) {
    if (cancelControllers.current.has(jobId)) return
    const controller = new AbortController()
    cancelControllers.current.set(jobId, controller)
    setCancellingJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]))
    setAudioError('')
    try {
      await audioApi.cancel(jobId, controller.signal)
      if (controller.signal.aborted) return
      if (resumeJobId === jobId) setResumeJobId(undefined)
      refreshAudioJobs()
    } catch (issue) {
      if (!controller.signal.aborted) setAudioError(meetingErrorMessage(issue))
    } finally {
      if (cancelControllers.current.get(jobId) === controller) cancelControllers.current.delete(jobId)
      if (!controller.signal.aborted) setCancellingJobIds((prev) => prev.filter((id) => id !== jobId))
    }
  }

  useEffect(() => {
    if (
      attempt === 0 &&
      draft?.meetings &&
      (draft.meetingsShared === undefined || draft.meetingsShared === isShared) &&
      !(draft.pending && draft.pendingShared === isShared) &&
      draft.loadedAt &&
      Date.now() - draft.loadedAt < 2000
    ) {
      setMeetings(draft.meetings)
      return
    }
    let stale = false
    const promise = attempt === 0 && draft?.pending && draft.pendingShared === isShared
      ? draft.pending
      : access.list().then((items) => {
          if (draft) {
            draft.meetings = items
            draft.meetingsShared = isShared
            draft.loadedAt = Date.now()
          }
          return items
        })
    promise.then((items) => { if (!stale) setMeetings(items) })
      .catch((issue) => { if (!stale) setError(meetingErrorMessage(issue)) })
    return () => { stale = true }
  }, [access, attempt, draft, isShared])

  return {
    meetings,
    audioJobs,
    cancellingJobIds,
    audioError,
    resumeJobId,
    setResumeJobId,
    error,
    setError,
    refreshMeetings: () => setAttempt((n) => n + 1),
    refreshAudioJobs,
    cancelAudioDraft,
  }
}
