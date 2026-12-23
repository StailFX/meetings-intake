import { Button, ButtonBase } from '@replica/ui'
import type { Identity, TeamMembership } from '../../../apiClient'
import { ROLE_LABELS } from '../model/types'

export function UserMenuDropdown({
  account,
  teams,
  switchingTeam,
  hasAccountUpdate,
  onSwitchTeam,
  onOpenCreateTeam,
  onOpenProfile,
  onLogout,
}: {
  account: Identity
  teams: TeamMembership[]
  switchingTeam: boolean
  hasAccountUpdate: boolean
  onSwitchTeam?: (teamId: string) => void
  onOpenCreateTeam: () => void
  onOpenProfile: () => void
  onLogout: () => void
}) {
  return (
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
                onClick={() => onSwitchTeam(team.id)}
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
        {hasAccountUpdate && (
          <>
            <ButtonBase type="button" className="um-action-btn" onClick={onOpenCreateTeam}>
              <span>+ Новая команда</span>
            </ButtonBase>
            <ButtonBase type="button" className="um-action-btn" onClick={onOpenProfile}>
              <span>Профиль и пароль</span>
            </ButtonBase>
          </>
        )}
        <Button variant="secondary" onClick={onLogout}>Выйти</Button>
      </div>
    </div>
  )
}
