import { Button, Select } from '@replica/ui'
import type { Role } from '../../../apiClient'
import { pluralTasks } from '../model/links'
import { ROLE_LABELS, ROLE_OPTIONS, type Member } from '../model/types'

export function MemberRow({
  member,
  isSelf,
  isOwner,
  busy,
  onChangeRole,
  onRemove,
  onIssuePasswordReset,
}: {
  member: Member
  isSelf: boolean
  isOwner: boolean
  busy: boolean
  onChangeRole: (member: Member, next: Role) => void
  onRemove: (member: Member) => void
  onIssuePasswordReset: (member: Member) => void
}) {
  return (
    <article className="tm-member-row">
      <div>
        <div className="tm-member-meta">
          <strong>{member.name}</strong>
          {typeof member.openTaskCount === 'number' && member.openTaskCount > 0 && (
            <span className="tm-task-pill">{pluralTasks(member.openTaskCount)}</span>
          )}
        </div>
        {member.email && <span>{member.email}</span>}
      </div>
      {!isOwner || isSelf ? (
        <>
          <p>{ROLE_LABELS[member.role]}{isSelf ? ' · Вы' : ''}</p>
          {isOwner && isSelf && (
            <div className="tm-member-actions">
              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => onIssuePasswordReset(member)}>
                Ссылка для смены пароля
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          <Select
            aria-label={`Роль: ${member.name}`}
            disabled={busy}
            options={ROLE_OPTIONS}
            value={member.role}
            onChange={next => onChangeRole(member, next)}
          />
          <div className="tm-member-actions">
            <Button variant="danger" disabled={busy} onClick={() => onRemove(member)}>Удалить</Button>
          </div>
        </>
      )}
    </article>
  )
}
