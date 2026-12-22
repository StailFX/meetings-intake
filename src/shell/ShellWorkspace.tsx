import type { MutableRefObject, RefObject } from 'react'
import AgendaScreen from '../AgendaScreen'
import type { ApiServices, Identity } from '../apiClient'
import { AudioGuard } from '../AudioImport'
import { ConfirmationContext } from '../ConfirmAction'
import MeetingImportScreen from '../MeetingImportScreen'
import { SERVER_WORKSPACE, sandbox, type FeatureFlags } from '../releaseRuntime'
import { RemoteSlot } from '../RemoteSlot'
import { ShellErrorBoundary } from '../ShellErrorBoundary'
import { SourcesScreen } from '../SourcesScreen'
import { Team } from '../Team'
import { SECTION_TITLES } from './navConfig'
import { DisabledSectionNotice, SandboxProtocolCard } from './ShellDisabledSection'
import { MainContent } from './shellLayout.styles'
import { SandboxBanner, StageContainer } from './shellStage.styles'
import type { ParsedRoute, RemoteSlotConfig, ShellCaches } from './types'

type ConfirmRequest = (opts: { title: string; description: string; label: string; onConfirm: () => void }) => void

export function ShellWorkspace({
  mainRef, displayedUrl, displayedParsed, displayedViewKey, displayedRemote,
  stageLeaving, subviewTransition, account, actor, apiBaseUrl, canViewTeam, writable,
  flags, services, caches, audioActive, request, navigate, applyAccountUpdate,
}: {
  mainRef: RefObject<HTMLElement>; displayedUrl: URL; displayedParsed: ParsedRoute; displayedViewKey: string
  displayedRemote: RemoteSlotConfig | null; stageLeaving: boolean; subviewTransition: boolean
  account: Identity | null; actor: string; apiBaseUrl: string; canViewTeam: boolean; writable: boolean
  flags: FeatureFlags; services: ApiServices; caches: ShellCaches; audioActive: MutableRefObject<boolean>
  request: ConfirmRequest; navigate: (path: string) => void; applyAccountUpdate: (next: Identity, toast?: string) => void
}) {
  const prefill = displayedUrl.searchParams.get('agendaId') || displayedUrl.searchParams.get('title')
    ? {
        agendaId: displayedUrl.searchParams.get('agendaId') ?? undefined,
        title: displayedUrl.searchParams.get('title') ?? undefined,
        meetingDate: displayedUrl.searchParams.get('date') ?? undefined,
        participants: displayedUrl.searchParams.get('participants') ?? undefined,
      }
    : undefined

  return (
    <MainContent ref={mainRef} tabIndex={-1} className="rs-main">
      {sandbox && (
        <SandboxBanner className="rs-card rs-sandbox-banner" aria-label="Локальный режим">
          <strong>Локальный режим</strong>
          <p>Данные сохраняются только в этом браузере.</p>
          <a className="rs-link-btn" href={SERVER_WORKSPACE} target="_blank" rel="noreferrer">
            Перейти в общее пространство
          </a>
        </SandboxBanner>
      )}
      <StageContainer
        key={displayedViewKey}
        $leaving={stageLeaving}
        $subview={subviewTransition}
        data-leaving={stageLeaving ? '' : undefined}
        className="rs-stage"
      >
        <ShellErrorBoundary
          resetKey={displayedUrl.pathname + displayedUrl.search}
          title={SECTION_TITLES[displayedParsed.section]}
          onHome={displayedParsed.route === '/meetings' ? undefined : () => navigate('/meetings')}
        >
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
                  prefill={prefill} meetingId={displayedParsed.meetingId} navigate={navigate}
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
        </ShellErrorBoundary>
      </StageContainer>
    </MainContent>
  )
}
