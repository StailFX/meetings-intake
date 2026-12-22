import { ReplicaMark, Select } from '@replica/ui'
import type { MouseEvent, RefObject } from 'react'
import type { Identity } from '../apiClient'
import { configuredApp, routeHref, sandbox } from '../releaseRuntime'
import { UserMenu } from '../Team'
import { Sidebar, SidebarInner } from './shellLayout.styles'
import { AudioLink } from './shellStage.styles'
import type { NavItem, SectionKey, ShellBilling } from './types'

function NavIcon({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

export function ShellSidebar({
  account,
  apiBaseUrl,
  actor,
  actorOptions,
  changeActor,
  logout,
  onSwitchTeam,
  onAccountUpdated,
  onOpenCreateTeam,
  onOpenProfile,
  switchingTeam,
  visibleNavItems,
  activeSection,
  activeNavRef,
  markerRef,
  onNavClick,
  monetizationEnabled,
  billing,
  canViewTeam,
  writable,
}: {
  account: Identity | null
  apiBaseUrl: string
  actor: string
  actorOptions: { value: string; label: string }[]
  changeActor: (next: string) => void
  logout: () => void
  onSwitchTeam: (teamId: string) => void
  onAccountUpdated: (next: Identity, toast?: string) => void
  onOpenCreateTeam: () => void
  onOpenProfile: () => void
  switchingTeam: boolean
  visibleNavItems: NavItem[]
  activeSection: SectionKey
  activeNavRef: RefObject<HTMLAnchorElement>
  markerRef: RefObject<HTMLSpanElement>
  onNavClick: (event: MouseEvent<HTMLAnchorElement>, href: string) => void
  monetizationEnabled: boolean
  billing?: ShellBilling
  canViewTeam: boolean
  writable: boolean
}) {
  const brandHome = '/meetings'
  const audioPath = '/meetings?source=audio'
  const hideAudioCta = activeSection === 'meetings' || activeSection === 'protocol'

  return (
    <Sidebar className="rs-side" aria-label="Навигация Реплики">
      <SidebarInner className="rs-side-inner">
        <div className="rs-brand-row">
          <a className="rs-brand" href={routeHref(brandHome)} onClick={(e) => onNavClick(e, brandHome)}>
            <ReplicaMark className="rs-logo" size={34} inverted />
            Реплика
          </a>
          {account ? (
            <div className="rs-mobile-role">
              <UserMenu
                mobile
                account={account}
                apiBaseUrl={apiBaseUrl}
                logout={logout}
                onSwitchTeam={onSwitchTeam}
                onAccountUpdated={onAccountUpdated}
                onOpenCreateTeam={onOpenCreateTeam}
                onOpenProfile={onOpenProfile}
                switchingTeam={switchingTeam}
              />
            </div>
          ) : (
            <div className="rs-mobile-role rs-mobile-role-picker">
              <span>Роль</span>
              <Select size="sm" aria-label="Участник (мобильный)" value={actor} options={actorOptions} onChange={changeActor} />
            </div>
          )}
        </div>

        <div className="rs-space">{account?.team.name || configuredApp.workspaceName || 'Рабочее пространство'}</div>
        <nav className="rs-nav-list" aria-label="Разделы">
          <span className="rs-nav-marker" aria-hidden="true" ref={markerRef} />
          {visibleNavItems.map((item) => {
            const active = activeSection === item.key
            return (
              <a
                key={item.key}
                ref={active ? activeNavRef : undefined}
                href={routeHref(item.href)}
                className={`rs-nav-item${active ? ' rs-nav-on' : ''}`}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => onNavClick(e, item.href)}
              >
                <NavIcon path={item.icon} />
                <span className="rs-nav-full">{item.label}</span>
                <span className="rs-nav-short" aria-hidden="true">{item.shortLabel}</span>
              </a>
            )
          })}
        </nav>

        {!sandbox && monetizationEnabled && billing && canViewTeam && (
          <a
            className="rs-side-plan"
            href={routeHref('/team')}
            onClick={(event) => onNavClick(event, '/team')}
            title="Тариф и лимиты авторазборов команды"
          >
            <span className="rs-side-plan-row">
              <span>{billing.plan === 'team' ? 'Team' : 'Free'}</span>
              <span>{billing.monthlyRunsUsed} / {billing.monthlyRunsLimit}</span>
            </span>
            <span className="rs-side-plan-bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, Math.round((100 * billing.monthlyRunsUsed) / Math.max(1, billing.monthlyRunsLimit)))}%` }} />
            </span>
          </a>
        )}

        {!sandbox && writable && (
          <div className="rs-side-foot" data-hidden={hideAudioCta ? 'true' : undefined} aria-hidden={hideAudioCta ? true : undefined}>
            <AudioLink href={routeHref(audioPath)} tabIndex={hideAudioCta ? -1 : undefined} onClick={(event) => onNavClick(event, audioPath)}>
              Загрузить аудио
            </AudioLink>
          </div>
        )}
      </SidebarInner>
    </Sidebar>
  )
}
