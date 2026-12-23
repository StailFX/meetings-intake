import type { MutableRefObject, RefObject } from 'react'
import type { ApiServices, Identity } from '../../../apiClient'
import { SERVER_WORKSPACE, sandbox, type FeatureFlags } from '../../../releaseRuntime'
import { ShellErrorBoundary } from '../../../ShellErrorBoundary'
import { SECTION_TITLES } from '../model/navConfig'
import type { ConfirmRequest, ParsedRoute, RemoteSlotConfig, ShellCaches } from '../model/types'
import { MainContent } from '../styles/layout'
import { SandboxBanner } from '../styles/stageCards'
import { StageContainer } from '../styles/stageMotion'
import { WorkspaceSections } from './WorkspaceSections'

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
          <WorkspaceSections
            displayedUrl={displayedUrl} displayedParsed={displayedParsed} displayedRemote={displayedRemote}
            account={account} actor={actor} apiBaseUrl={apiBaseUrl} canViewTeam={canViewTeam} writable={writable}
            flags={flags} services={services} caches={caches} audioActive={audioActive} request={request}
            navigate={navigate} applyAccountUpdate={applyAccountUpdate}
          />
        </ShellErrorBoundary>
      </StageContainer>
    </MainContent>
  )
}
