import { Button } from '@replica/ui'
import type { Identity, Role } from '../../../apiClient'
import { Panel } from '../../../GuestAccess'
import type { Member } from '../model/types'
import {
  MemberSkeletonRow,
  MembersBody,
  MembersErrorBox,
  MembersSkeleton,
  TeamSkeletonBar,
} from '../styles/members'
import { MemberRow } from './MemberRow'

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
            <MemberRow
              key={member.id}
              member={member}
              isSelf={member.id === account.user.id}
              isOwner={isOwner}
              busy={busy}
              onChangeRole={onChangeRole}
              onRemove={onRemove}
              onIssuePasswordReset={onIssuePasswordReset}
            />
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
