import { Button, Select, TextField } from '@replica/ui'
import type { FormEvent } from 'react'
import type { Role, TeamInvite } from '../apiClient'
import { Panel } from '../GuestAccess'
import {
  INVITE_STATUS_LABELS,
  ROLE_LABELS,
  ROLE_OPTIONS,
  copyText,
  formatShortDate,
} from './teamLinks'

export function TeamInvitesPanel({
  role,
  setRole,
  url,
  copied,
  setCopied,
  error,
  busy,
  invites,
  sessionInviteUrls,
  onSubmitInvite,
  onReissue,
  onRevoke,
}: {
  role: Role
  setRole: (role: Role) => void
  url: string
  copied: string
  setCopied: (msg: string) => void
  error: string
  busy: boolean
  invites: TeamInvite[] | null
  sessionInviteUrls: Record<string, string>
  onSubmitInvite: (event: FormEvent<HTMLFormElement>) => void
  onReissue: (inviteId: string) => void
  onRevoke: (inviteId: string) => void
}) {
  return (
    <Panel>
      <h2>Пригласить участника</h2>
      <form className="tm-invite-form" noValidate onSubmit={onSubmitInvite}>
        <TextField label="Email приглашённого (необязательно)" name="email" type="email" maxLength={254} />
        <Select label="Роль в команде" options={ROLE_OPTIONS} value={role} onChange={setRole} />
        <Button type="submit" disabled={busy}>Создать приглашение</Button>
      </form>
      {url && (
        <div className="tm-link-box">
          <TextField label="Ссылка на приглашение" readOnly value={url} onFocus={e => e.currentTarget.select()} />
          <div className="tm-link-actions">
            <Button variant="secondary" onClick={() => void copyText(url, setCopied)}>Скопировать ссылку</Button>
            {copied && <p role="status">{copied}</p>}
          </div>
        </div>
      )}
      {error && <p role="alert">{error}</p>}

      {invites && invites.length > 0 && (
        <div className="tm-invites-section">
          <h3>Приглашения ({invites.length})</h3>
          <div className="tm-invite-list">
            {invites.map(item => {
              const knownHref = sessionInviteUrls[item.id]
              return (
                <div key={item.id} className="tm-invite-row">
                  <div className="tm-invite-info">
                    <div className="tm-invite-primary">
                      <strong>{item.email ?? 'По ссылке (любой email)'}</strong>
                      <span>· {ROLE_LABELS[item.role]}</span>
                      <span className="tm-status-badge" data-status={item.status}>
                        {INVITE_STATUS_LABELS[item.status]}
                      </span>
                    </div>
                    <span className="tm-invite-sub">
                      Создано {formatShortDate(item.createdAt)} · действует до {formatShortDate(item.expiresAt)}
                    </span>
                  </div>
                  <div className="tm-invite-actions">
                    {knownHref && item.status === 'active' && (
                      <Button type="button" variant="secondary" size="sm" onClick={() => void copyText(knownHref, setCopied)}>
                        Скопировать
                      </Button>
                    )}
                    {item.status !== 'used' && (
                      <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => onReissue(item.id)}>
                        Перевыпустить
                      </Button>
                    )}
                    {item.status === 'active' && (
                      <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => onRevoke(item.id)}>
                        Отозвать
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Panel>
  )
}
