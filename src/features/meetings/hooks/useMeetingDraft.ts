import { useEffect, useState } from 'react'
import { sharedMeetings, type MeetingAccess, type MeetingSummary } from '../../../meetingApi'
import { sandbox } from '../../../releaseRuntime'
import { meetingErrorMessage } from '../model/format'
import type { MeetingDraft } from '../model/types'
import { useAudioDraftJobs } from './useAudioDraftJobs'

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
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const audio = useAudioDraftJobs(loadDrafts)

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
    ...audio,
    error,
    setError,
    refreshMeetings: () => setAttempt((n) => n + 1),
  }
}
