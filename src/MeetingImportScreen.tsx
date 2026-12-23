/// <reference types="vite/client" />
export { participantNames } from './participantNames'
export { prewarmMeetings } from './features/meetings/model/navigation'
export type { MeetingDraft, MeetingPrefill } from './features/meetings/model/types'

import { MeetingIndex } from './features/meetings/components/MeetingIndex'
import { MeetingsLayout } from './features/meetings/components/MeetingsLayout'
import { SavedMeetingRoute } from './features/meetings/components/SavedMeetingRoute'
import type { ImportRoute } from './features/meetings/model/types'
import { localMeetings, sharedMeetings } from './meetingApi'

export default function MeetingImportScreen({
  initialSource,
  draft,
  aiParse = true,
  meetingId,
  shared = false,
  embedded = false,
  teamMode = false,
  canInvite = false,
  prefill,
  navigate,
}: ImportRoute) {
  const access = shared ? sharedMeetings : localMeetings
  return (
    <MeetingsLayout embedded={embedded}>
      {meetingId ? (
        <SavedMeetingRoute
          aiParse={aiParse}
          teamMode={teamMode}
          access={access}
          draft={draft}
          key={JSON.stringify([meetingId, shared])}
          meetingId={meetingId}
          navigate={navigate}
        />
      ) : (
        <MeetingIndex
          draft={draft}
          aiParse={aiParse}
          embedded={embedded}
          teamMode={teamMode}
          canInvite={canInvite}
          prefill={prefill}
          key={JSON.stringify([shared, prefill?.agendaId ?? ''])}
          initialSource={initialSource}
          access={access}
          navigate={navigate}
        />
      )}
    </MeetingsLayout>
  )
}
