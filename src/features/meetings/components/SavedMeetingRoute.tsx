import { useEffect, useRef, useState } from 'react'
import { sharedMeetings, type MeetingAccess } from '../../../meetingApi'
import type { SavedMeeting } from '../../../meetingStorage'
import { routeHref, sandbox } from '../../../releaseRuntime'
import { useTeamMemberNames } from '../hooks/useTeamMembers'
import { meetingErrorMessage } from '../model/format'
import { invalidateDraftList, spaClick } from '../model/navigation'
import type { MeetingDraft } from '../model/types'
import { ImportSkeletonBar } from '../styles/primitives'
import { SavedMeetingView } from './SavedMeetingView'

type Props = {
  aiParse: boolean; teamMode?: boolean; meetingId: string; access: MeetingAccess
  navigate?: (path: string) => void; draft?: MeetingDraft
}

export function SavedMeetingRoute({ meetingId, access, navigate, aiParse, teamMode, draft }: Props) {
  const detailKey = meetingId
  const teamMembers = useTeamMemberNames(Boolean(teamMode && access === sharedMeetings && !sandbox))
  const [saved, setSaved] = useState<SavedMeeting | undefined>(() => draft?.byId?.get(detailKey))
  const [error, setError] = useState('')

  useEffect(() => {
    let stale = false
    async function load() {
      try {
        const meeting = await access.get(meetingId)
        if (!meeting) throw new Error('Встреча не найдена.')
        if (!stale) {
          if (draft) { draft.byId ??= new Map(); draft.byId.set(detailKey, meeting) }
          setSaved(meeting)
        }
      } catch (issue) {
        if (!stale) {
          draft?.byId?.delete(detailKey); setSaved(undefined); setError(meetingErrorMessage(issue))
        }
      }
    }
    void load()
    return () => { stale = true }
  }, [meetingId, detailKey, access, draft])

  const initialPendingError = useRef(
    draft?.pendingError?.meetingId === meetingId
      ? { text: draft.pendingError.text, planLimit: draft.pendingError.planLimit }
      : undefined,
  ).current

  useEffect(() => {
    if (draft?.pendingError?.meetingId === meetingId) draft.pendingError = undefined
  }, [draft, meetingId])

  if (error) {
    return <><p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p><p role="alert">{error}</p></>
  }

  if (!saved) {
    return (
      <>
        <p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p>
        <div role="status" className="ri-card ri-skeleton-stack" aria-busy="true">
          <ImportSkeletonBar className="ri-skeleton ri-skel-title" />
          <ImportSkeletonBar className="ri-skeleton ri-skel-sub" />
          <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
          <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
          <span className="ri-sr-only">Загрузка встречи…</span>
        </div>
      </>
    )
  }

  return (
    <SavedMeetingView
      aiParse={aiParse} teamMode={teamMode} meeting={saved} access={access}
      teamMembers={teamMembers} navigate={navigate} initialError={initialPendingError}
      onUpdated={(updated) => {
        invalidateDraftList(draft)
        if (draft) { draft.byId ??= new Map(); draft.byId.set(detailKey, updated) }
        setSaved(updated)
      }}
      onDeleted={() => invalidateDraftList(draft, detailKey)}
      onRunCreated={() => invalidateDraftList(draft, detailKey)}
    />
  )
}
