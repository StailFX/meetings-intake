import { Button, ButtonBase } from '@replica/ui'
import { useRef, useState } from 'react'
import type { Identity } from '../apiClient'
import { AccountDialogs, type AccountDialogKind } from './AccountDialogs'
import { ROLE_LABELS } from './teamLinks'
import { Profile } from './userMenu.styles'

export function UserMenu({
  account,
  apiBaseUrl,
  logout,
  onSwitchTeam,
  onAccountUpdated,
  onOpenCreateTeam,
  onOpenProfile,
  switchingTeam = false,
  mobile,
}: {
  account: Identity
  apiBaseUrl?: string
  logout: () => void
  onSwitchTeam?: (teamId: string) => void
  onAccountUpdated?: (next: Identity, toast?: string) => void
  onOpenCreateTeam?: () => void
  onOpenProfile?: () => void
  switchingTeam?: boolean
  mobile?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [localDialog, setLocalDialog] = useState<AccountDialogKind>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  const externallyManaged = Boolean(onOpenCreateTeam && onOpenProfile)
  const teams = account.teams && account.teams.length > 0
    ? account.teams
    : [{ id: account.team.id, name: account.team.name, role: account.role }]

  function handleOpenCreateTeam() {
    setOpen(false)
    if (onOpenCreateTeam) onOpenCreateTeam()
    else setLocalDialog('create-team')
  }

  function handleOpenProfile() {
    setOpen(false)
    if (onOpenProfile) onOpenProfile()
    else setLocalDialog('profile')
  }

  return (
    <>
      <Profile
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
        onKeyDown={e => { if (open && e.key === 'Escape') { setOpen(false); trigger.current?.focus() } }}
      >
        <ButtonBase ref={trigger} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {!mobile && <span className="rs-avatar" aria-hidden="true">{account.user.name.trim().slice(0, 1).toUpperCase()}</span>}
          <span>{account.user.name}{!mobile && ' · ' + ROLE_LABELS[account.role]}</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </ButtonBase>
        {open && (
          <div>
            <div className="um-head">
              <strong>{account.user.name} · {ROLE_LABELS[account.role]}</strong>
              <span className="um-sub">{account.team.name}</span>
              <span className="um-sub">{account.user.email}</span>
            </div>
            {teams.length > 1 && onSwitchTeam && (
              <div className="um-section">
                <span className="um-label">Команды</span>
                {teams.map(team => {
                  const active = team.id === account.team.id
                  return (
                    <ButtonBase
                      key={team.id}
                      type="button"
                      className="um-team-btn"
                      aria-current={active ? 'true' : undefined}
                      disabled={active || switchingTeam}
                      onClick={() => { setOpen(false); onSwitchTeam(team.id) }}
                    >
                      <span className="um-team-name">
                        <span>{team.name}</span>
                        <span className="um-team-role">{ROLE_LABELS[team.role]}</span>
                      </span>
                      {active && <span className="um-check" aria-hidden="true">✓</span>}
                    </ButtonBase>
                  )
                })}
              </div>
            )}
            <div className="um-actions">
              {onAccountUpdated && (
                <>
                  <ButtonBase type="button" className="um-action-btn" onClick={handleOpenCreateTeam}>
                    <span>+ Новая команда</span>
                  </ButtonBase>
                  <ButtonBase type="button" className="um-action-btn" onClick={handleOpenProfile}>
                    <span>Профиль и пароль</span>
                  </ButtonBase>
                </>
              )}
              <Button variant="secondary" onClick={() => { setOpen(false); logout() }}>Выйти</Button>
            </div>
          </div>
        )}
      </Profile>
      {!externallyManaged && (
        <AccountDialogs
          account={account}
          apiBaseUrl={apiBaseUrl}
          activeDialog={localDialog}
          onClose={() => setLocalDialog(null)}
          onAccountUpdated={onAccountUpdated}
        />
      )}
    </>
  )
}
