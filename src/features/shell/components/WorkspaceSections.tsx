import type { MutableRefObject } from 'react'
import AgendaScreen from '../../../AgendaScreen'
import type { ApiServices, Identity } from '../../../apiClient'
import { AudioGuard } from '../../../AudioImport'
import { ConfirmationContext } from '../../../ConfirmAction'
import MeetingImportScreen from '../../../MeetingImportScreen'
import { sandbox, type FeatureFlags } from '../../../releaseRuntime'
import { RemoteSlot } from '../../../RemoteSlot'
import { SourcesScreen } from '../../../SourcesScreen'
import { Team } from '../../../Team'
import type { ConfirmRequest, ParsedRoute, RemoteSlotConfig, ShellCaches } from '../model/types'
import { DisabledSectionNotice, SandboxProtocolCard } from './ShellDisabledSection'

function extractMeetingPrefill(url: URL) {
  if (!url.searchParams.get('agendaId') && !url.searchParams.get('title')) return undefined
  return {
    agendaId: url.searchParams.get('agendaId') ?? undefined,
    title: url.searchParams.get('title') ?? undefined,
    meetingDate: url.searchParams.get('date') ?? undefined,
    participants: url.searchParams.get('participants') ?? undefined,
  }
}

export function WorkspaceSections({
  displayedUrl, displayedParsed, displayedRemote, account, actor, apiBaseUrl,
  canViewTeam, writable, flags, services, caches, audioActive, request, navigate, applyAccountUpdate,
}: {
  displayedUrl: URL; displayedParsed: ParsedRoute; displayedRemote: RemoteSlotConfig | null
  account: Identity | null; actor: string; apiBaseUrl: string; canViewTeam: boolean; writable: boolean
  flags: FeatureFlags; services: ApiServices; caches: ShellCaches; audioActive: MutableRefObject<boolean>
  request: ConfirmRequest; navigate: (path: string) => void; applyAccountUpdate: (next: Identity, toast?: string) => void
}) {
  return (
    <>
      {displayedParsed.section === 'team' && canViewTeam && account && (
        <Team
          key={account.team.id} account={account} cache={caches.teamCache}
          apiBaseUrl={apiBaseUrl} monetizationEnabled={flags.monetization} onAccountUpdated={applyAccountUpdate}
        />
      )}
      {displayedParsed.section === 'meetings' && writable && (
        <ConfirmationContext.Provider value={request}>
          <AudioGuard.Provider value={audioActive}>
            <MeetingImportScreen
              key={JSON.stringify([account?.team.id, account?.user.id, actor])}
              draft={caches.meetingDraft} aiParse={flags.aiParse} embedded shared={!sandbox}
              teamMode={Boolean(account)} canInvite={account?.role === 'owner'}
              initialSource={!sandbox && displayedUrl.searchParams.get('source') === 'audio' ? 'audio' : undefined}
              prefill={extractMeetingPrefill(displayedUrl)} meetingId={displayedParsed.meetingId} navigate={navigate}
            />
          </AudioGuard.Provider>
        </ConfirmationContext.Provider>
      )}
      {displayedParsed.section === 'protocol' && sandbox && (
        <SandboxProtocolCard onMeetings={() => navigate('/meetings')} />
      )}
      {displayedRemote && (
        <RemoteSlot
          url={displayedRemote.url} title={displayedRemote.title} mountKey={displayedRemote.mountKey}
          warmCache={caches.remoteWarmCache} cacheSlot={displayedRemote.cacheSlot} context={displayedRemote.context}
        />
      )}
      {displayedParsed.section === 'followup' && !flags.followup && (
        <DisabledSectionNotice title="Раздел «Сводка» недоступен" description="Сводка отключена для этой команды." onMeetings={() => navigate('/meetings')} />
      )}
      {displayedParsed.section === 'agenda' && (!flags.agenda || !writable) && (
        <DisabledSectionNotice
          title="Раздел «Повестка» недоступен"
          description={!writable ? 'Повестки доступны владельцу и ведущему команды.' : 'Повестки отключены для этой команды.'}
          onMeetings={() => navigate('/meetings')}
        />
      )}
      {displayedParsed.section === 'agenda' && writable && flags.agenda && (
        <AgendaScreen
          id={displayedParsed.id}
          host={{
            questionId: displayedParsed.id === 'new' ? displayedUrl.searchParams.get('questionId') : null,
            taskId: displayedParsed.id === 'new' ? displayedUrl.searchParams.get('taskId') : null,
            teamMode: Boolean(account), embedded: true, aiParseEnabled: flags.aiParse,
            navigate, services, cache: caches.agendaCache,
          }}
        />
      )}
      {(displayedParsed.section === 'sources' || (displayedParsed.section === 'meetings' && !writable)) && (
        <SourcesScreen
          key={displayedUrl.pathname}
          listPath={displayedParsed.section === 'meetings' ? '/meetings' : '/sources'}
          writable={writable} canContribute={!sandbox && (account ? account.role !== 'viewer' : true)}
          followupEnabled={flags.followup} meetingId={displayedParsed.meetingId}
          segmentId={displayedParsed.section === 'sources' ? displayedParsed.segmentId : undefined}
          search={displayedUrl.search} services={services} navigate={navigate} cache={caches.sourcesCache}
        />
      )}
    </>
  )
}
