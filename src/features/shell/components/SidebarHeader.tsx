import { ReplicaMark, Select } from '@replica/ui'
import type { MouseEvent } from 'react'
import type { Identity } from '../../../apiClient'
import { routeHref } from '../../../releaseRuntime'
import { UserMenu } from '../../../Team'

export function SidebarHeader({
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
  onNavClick,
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
  onNavClick: (event: MouseEvent<HTMLAnchorElement>, href: string) => void
}) {
  const brandHome = '/meetings'
  return (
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
  )
}
