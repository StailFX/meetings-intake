import type { MouseEvent, RefObject } from 'react'
import type { Identity } from '../../../apiClient'
import { configuredApp, routeHref } from '../../../releaseRuntime'
import type { NavItem, SectionKey, ShellBilling } from '../model/types'
import { Sidebar, SidebarInner } from '../styles/layout'
import { SidebarHeader } from './SidebarHeader'
import { SidebarPlanCard } from './SidebarPlanCard'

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
  return (
    <Sidebar className="rs-side" aria-label="Навигация Реплики">
      <SidebarInner className="rs-side-inner">
        <SidebarHeader
          account={account} apiBaseUrl={apiBaseUrl} actor={actor} actorOptions={actorOptions}
          changeActor={changeActor} logout={logout} onSwitchTeam={onSwitchTeam}
          onAccountUpdated={onAccountUpdated} onOpenCreateTeam={onOpenCreateTeam}
          onOpenProfile={onOpenProfile} switchingTeam={switchingTeam} onNavClick={onNavClick}
        />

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

        <SidebarPlanCard
          monetizationEnabled={monetizationEnabled} billing={billing} canViewTeam={canViewTeam}
          writable={writable} activeSection={activeSection} onNavClick={onNavClick}
        />
      </SidebarInner>
    </Sidebar>
  )
}
