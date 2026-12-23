import { Select } from '@replica/ui'
import type { Identity } from '../../../apiClient'
import { UserMenu } from '../../../Team'
import { SUBTITLES } from '../model/navConfig'
import type { SectionKey } from '../model/types'
import { TopBar } from '../styles/layout'
import { CrumbTitle } from '../styles/stageMotion'

export function ShellTopbar({
  account,
  apiBaseUrl,
  actor,
  actorOptions,
  changeActor,
  activeSection,
  writable,
  logout,
  onSwitchTeam,
  onAccountUpdated,
  onOpenCreateTeam,
  onOpenProfile,
  switchingTeam,
}: {
  account: Identity | null
  apiBaseUrl: string
  actor: string
  actorOptions: { value: string; label: string }[]
  changeActor: (next: string) => void
  activeSection: SectionKey
  writable: boolean
  logout: () => void
  onSwitchTeam: (teamId: string) => void
  onAccountUpdated: (next: Identity, toast?: string) => void
  onOpenCreateTeam: () => void
  onOpenProfile: () => void
  switchingTeam: boolean
}) {
  return (
    <TopBar className="rs-top">
      <div className="rs-crumb">
        <span className="rs-crumb-root" title={account?.team.name}>{account?.team.name ?? 'Команда'}</span>
        <span className="rs-crumb-sep" aria-hidden="true">/</span>
        <CrumbTitle key={activeSection}>
          {!writable && activeSection === 'meetings' ? 'Встречи' : SUBTITLES[activeSection]}
        </CrumbTitle>
      </div>
      <div className="rs-top-controls">
        {account ? (
          <UserMenu
            account={account}
            apiBaseUrl={apiBaseUrl}
            logout={logout}
            onSwitchTeam={onSwitchTeam}
            onAccountUpdated={onAccountUpdated}
            onOpenCreateTeam={onOpenCreateTeam}
            onOpenProfile={onOpenProfile}
            switchingTeam={switchingTeam}
          />
        ) : (
          <>
            <span className="rs-avatar" aria-hidden="true">{actor.trim().slice(0, 1).toUpperCase() || 'Р'}</span>
            <div className="rs-role">
              <span>Участник</span>
              <Select size="sm" aria-label="Участник" value={actor} options={actorOptions} onChange={changeActor} />
            </div>
          </>
        )}
      </div>
    </TopBar>
  )
}
