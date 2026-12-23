import { Button } from '@replica/ui'
import { useRef, useState } from 'react'
import type { Identity } from '../../../apiClient'
import { configuredApp, getEffectiveFeatureFlags } from '../../../releaseRuntime'
import { useTeamData } from '../hooks/useTeamData'
import type { Member, TeamCache } from '../model/types'
import { TeamLayout } from '../styles/layout'
import { TeamBillingPanel } from './TeamBillingPanel'
import { TeamInvitesPanel } from './TeamInvitesPanel'
import { TeamMemberDialogs } from './TeamMemberDialogs'
import { TeamMembersPanel } from './TeamMembersPanel'
import { TeamRenamePanel } from './TeamRenamePanel'

export function Team({
  account,
  cache,
  apiBaseUrl,
  monetizationEnabled = getEffectiveFeatureFlags().monetization,
  onAccountUpdated,
}: {
  account: Identity
  cache?: TeamCache
  apiBaseUrl?: string
  monetizationEnabled?: boolean
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const freeLimit = configuredApp.freeLimit ?? 3
  const teamLimit = configuredApp.teamLimit ?? 30
  const teamPrice = configuredApp.teamPrice ?? 1490
  const hadInitialMembers = useRef(Boolean(cache?.members)).current
  const [pendingRemoval, setPendingRemoval] = useState<Member | null>(null)
  const [reassignTo, setReassignTo] = useState('')

  const data = useTeamData({
    account, cache, apiBaseUrl, monetizationEnabled, freeLimit, teamLimit, onAccountUpdated,
  })

  return (
    <TeamLayout>
      <header className="rs-pagehead">
        <div className="tm-head-row">
          <div>
            <p className="rs-eyebrow">Реплика / Команда</p>
            <h1>{account.team.name}</h1>
          </div>
          {data.isOwner && !data.renaming && (
            <Button type="button" variant="secondary" size="sm" onClick={() => { data.setRenameErr(''); data.setRenaming(true) }}>
              Переименовать команду
            </Button>
          )}
        </div>
      </header>

      {data.isOwner && data.renaming && (
        <TeamRenamePanel
          teamNameInput={data.teamNameInput}
          setTeamNameInput={data.setTeamNameInput}
          renameErr={data.renameErr}
          setRenameErr={data.setRenameErr}
          busy={data.busy}
          onSubmit={data.saveTeamName}
          onCancel={() => { data.setRenaming(false); data.setTeamNameInput(account.team.name) }}
        />
      )}

      {data.isOwner && (
        <TeamInvitesPanel
          role={data.role} setRole={data.setRole} url={data.url} copied={data.copied} setCopied={data.setCopied}
          error={data.error} busy={data.busy} invites={data.invites} sessionInviteUrls={data.sessionInviteUrls}
          onSubmitInvite={data.submitInvite} onReissue={data.reissueInvite} onRevoke={data.revokeInvite}
        />
      )}

      <TeamMembersPanel
        account={account} isOwner={data.isOwner} members={data.members} hadInitialMembers={hadInitialMembers}
        loadError={data.loadError} busy={data.busy} onReload={() => data.load(false)}
        onChangeRole={(member, next) => data.updateMember(member, next)}
        onRemove={member => { setReassignTo(''); setPendingRemoval(member) }}
        onIssuePasswordReset={data.issuePasswordReset}
      />

      {monetizationEnabled && (
        <TeamBillingPanel
          billing={data.billing} freeLimit={freeLimit} teamLimit={teamLimit} teamPrice={teamPrice}
          isOwner={data.isOwner} planBusy={data.planBusy} planStatus={data.planStatus}
          planError={data.planError} onChangePlan={next => void data.changePlan(next)}
        />
      )}

      <TeamMemberDialogs
        members={data.members} pendingRemoval={pendingRemoval} reassignTo={reassignTo} setReassignTo={setReassignTo}
        onCancelRemoval={() => setPendingRemoval(null)}
        onConfirmRemoval={(member, reassignUserId) => data.updateMember(member, undefined, reassignUserId)}
        busy={data.busy} resetDialog={data.resetDialog} resetCopied={data.resetCopied}
        setResetCopied={data.setResetCopied} onCloseReset={() => data.setResetDialog(null)}
      />
    </TeamLayout>
  )
}
