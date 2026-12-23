import { Button, Select, TextField } from '@replica/ui'
import type { FormEvent } from 'react'
import type { Role, TeamInvite } from '../../../apiClient'
import { Panel } from '../../../GuestAccess'
import { copyText } from '../model/links'
import { ROLE_OPTIONS } from '../model/types'
import { InviteRow } from './InviteRow'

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
            {invites.map(item => (
              <InviteRow
                key={item.id}
                item={item}
                knownHref={sessionInviteUrls[item.id]}
                busy={busy}
                setCopied={setCopied}
                onReissue={onReissue}
                onRevoke={onRevoke}
              />
            ))}
          </div>
        </div>
      )}
    </Panel>
  )
}
