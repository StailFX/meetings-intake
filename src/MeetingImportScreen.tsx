/// <reference types="vite/client" />
export { participantNames } from './participantNames'
export { prewarmMeetings } from './meetings/meetingFormat'
export type { MeetingDraft, MeetingPrefill } from './meetings/types'

import { localMeetings, sharedMeetings } from './meetingApi'
import { MeetingIndex } from './meetings/MeetingIndex'
import { MeetingsLayout } from './meetings/meetingsPrimitives'
import { SavedMeetingRoute } from './meetings/SavedMeetingRoute'
import type { ImportRoute } from './meetings/types'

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
