import { Button, Select } from '@replica/ui'
import type { Identity, Role } from '../apiClient'
import { Panel } from '../GuestAccess'
import { ROLE_LABELS, ROLE_OPTIONS, pluralTasks, type Member } from './teamLinks'
import {
  MemberSkeletonRow,
  MembersBody,
  MembersErrorBox,
  MembersSkeleton,
  TeamSkeletonBar,
} from './teamPanels.styles'

export function TeamMembersPanel({
  account,
  isOwner,
  members,
  hadInitialMembers,
  loadError,
  busy,
  onReload,
  onChangeRole,
  onRemove,
  onIssuePasswordReset,
}: {
  account: Identity
  isOwner: boolean
  members: Member[] | null
  hadInitialMembers: boolean
  loadError: string
  busy: boolean
  onReload: () => void
  onChangeRole: (member: Member, next: Role) => void
  onRemove: (member: Member) => void
  onIssuePasswordReset: (member: Member) => void
}) {
  return (
    <Panel>
      <h2>Участники</h2>
      {!isOwner && (
        <p className="tm-readonly-note">
          Состав команды доступен для просмотра. Приглашать участников и управлять ролями может владелец команды.
        </p>
      )}
      {members ? (
        <MembersBody $animate={!hadInitialMembers}>
          {members.map(member => (
            <article key={member.id} className="tm-member-row">
              <div>
                <div className="tm-member-meta">
                  <strong>{member.name}</strong>
                  {typeof member.openTaskCount === 'number' && member.openTaskCount > 0 && (
                    <span className="tm-task-pill">{pluralTasks(member.openTaskCount)}</span>
                  )}
                </div>
                {member.email && <span>{member.email}</span>}
              </div>
              {!isOwner || member.id === account.user.id ? (
                <>
                  <p>{ROLE_LABELS[member.role]}{member.id === account.user.id ? ' · Вы' : ''}</p>
                  {isOwner && member.id === account.user.id && (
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
          ))}
        </MembersBody>
      ) : loadError ? (
        <MembersErrorBox>
          <p role="alert">{loadError}</p>
          <Button type="button" variant="secondary" onClick={onReload}>Повторить</Button>
        </MembersErrorBox>
      ) : (
        <MembersSkeleton role="status" aria-busy="true">
          <span className="rs-sr-only">Загружаем участников…</span>
          {[0, 1].map(i => (
            <MemberSkeletonRow key={i} aria-hidden="true">
              <div>
                <TeamSkeletonBar $w={i === 0 ? '156px' : '132px'} $h="16px" />
                <TeamSkeletonBar $w={i === 0 ? '210px' : '184px'} $h="13px" />
              </div>
              <TeamSkeletonBar $w="100%" $h="40px" $r="10px" />
              <TeamSkeletonBar $w="100%" $h="40px" $r="10px" />
            </MemberSkeletonRow>
          ))}
        </MembersSkeleton>
      )}
    </Panel>
  )
}
