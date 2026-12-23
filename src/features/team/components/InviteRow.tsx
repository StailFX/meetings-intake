import { Button } from '@replica/ui'
import type { TeamInvite } from '../../../apiClient'
import { copyText, formatShortDate } from '../model/links'
import { INVITE_STATUS_LABELS, ROLE_LABELS } from '../model/types'

export function InviteRow({
  item,
  knownHref,
  busy,
  setCopied,
  onReissue,
  onRevoke,
}: {
  item: TeamInvite
  knownHref?: string
  busy: boolean
  setCopied: (msg: string) => void
  onReissue: (inviteId: string) => void
  onRevoke: (inviteId: string) => void
}) {
  return (
    <div className="tm-invite-row">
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
}
