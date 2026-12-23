import { prewarmAgendas } from '../../../AgendaScreen'
import type { ApiServices } from '../../../apiClient'
import { prewarmMeetings } from '../../../MeetingImportScreen'
import { sandbox } from '../../../releaseRuntime'
import { prewarmRemoteSlot } from '../../../RemoteSlot'
import { prewarmSources } from '../../../SourcesScreen'
import { prewarmTeamMembers } from '../../../Team'
import type { ParsedRoute, RemoteSlotConfig, ShellCaches } from './types'

export function prewarmNextSection({
  parsed,
  sameSection,
  nextRemote,
  canViewTeam,
  writable,
  agendaEnabled,
  apiBaseUrl,
  services,
  caches,
}: {
  parsed: ParsedRoute
  sameSection: boolean
  nextRemote: RemoteSlotConfig | null
  canViewTeam: boolean
  writable: boolean
  agendaEnabled: boolean
  apiBaseUrl: string
  services: ApiServices
  caches: ShellCaches
}): string | undefined {
  const { remoteWarmCache, teamCache, agendaCache, sourcesCache, meetingDraft } = caches
  const parsedId = parsed.section === 'agenda' ? parsed.id : undefined
  const parsedMeetingId = 'meetingId' in parsed ? parsed.meetingId : undefined

  if (nextRemote) {
    if (!sameSection) {
      const existing = remoteWarmCache.entries.get(nextRemote.cacheSlot)
      const nextSig = `${nextRemote.url}\0${nextRemote.mountKey}`
      const isFreshPrewarm = !existing || existing.signature !== nextSig || Boolean(existing.error)
      prewarmRemoteSlot(remoteWarmCache, nextRemote)
      if (isFreshPrewarm) return nextRemote.cacheSlot
    }
    return undefined
  }
  if (parsed.section === 'team' && canViewTeam && !teamCache.members) {
    void prewarmTeamMembers(teamCache, apiBaseUrl)
  } else if (parsed.section === 'agenda' && writable && agendaEnabled && !parsedId && !agendaCache.agendas) {
    void prewarmAgendas(agendaCache, services)
  } else if (
    (parsed.section === 'sources' || (parsed.section === 'meetings' && !writable)) &&
    !parsedMeetingId &&
    !sourcesCache.meetings
  ) {
    void prewarmSources(sourcesCache, services)
  } else if (parsed.section === 'meetings' && writable && !parsedMeetingId && (!meetingDraft.meetings || !meetingDraft.loadedAt)) {
    void prewarmMeetings(meetingDraft, !sandbox)
  }
  return undefined
}
