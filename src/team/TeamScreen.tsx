import { Button, TextField } from '@replica/ui'
import { useRef, useState } from 'react'
import type { Identity } from '../apiClient'
import { Panel } from '../GuestAccess'
import { configuredApp, getEffectiveFeatureFlags } from '../releaseRuntime'
import { TeamLayout } from './team.styles'
import { TeamBillingPanel } from './TeamBillingPanel'
import { TeamInvitesPanel } from './TeamInvitesPanel'
import { type Member, type TeamCache } from './teamLinks'
import { TeamMemberDialogs } from './TeamMemberDialogs'
import { TeamMembersPanel } from './TeamMembersPanel'
import { useTeamData } from './useTeamData'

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
        <Panel>
          <h2>Название команды</h2>
          <form className="tm-rename-form" noValidate onSubmit={data.saveTeamName}>
            <TextField
              label="Новое название"
              name="teamName"
              value={data.teamNameInput}
              onChange={e => { data.setTeamNameInput(e.target.value); data.setRenameErr('') }}
              maxLength={150}
              required
            />
            <Button type="submit" loading={data.busy}>Сохранить</Button>
            <Button type="button" variant="secondary" disabled={data.busy} onClick={() => { data.setRenaming(false); data.setTeamNameInput(account.team.name) }}>
              Отмена
            </Button>
          </form>
          {data.renameErr && <p role="alert">{data.renameErr}</p>}
        </Panel>
      )}

      {data.isOwner && (
        <TeamInvitesPanel
          role={data.role}
          setRole={data.setRole}
          url={data.url}
          copied={data.copied}
          setCopied={data.setCopied}
          error={data.error}
          busy={data.busy}
          invites={data.invites}
          sessionInviteUrls={data.sessionInviteUrls}
          onSubmitInvite={data.submitInvite}
          onReissue={data.reissueInvite}
          onRevoke={data.revokeInvite}
        />
      )}

      <TeamMembersPanel
        account={account}
        isOwner={data.isOwner}
        members={data.members}
        hadInitialMembers={hadInitialMembers}
        loadError={data.loadError}
        busy={data.busy}
        onReload={() => data.load(false)}
        onChangeRole={(member, next) => data.updateMember(member, next)}
        onRemove={member => { setReassignTo(''); setPendingRemoval(member) }}
        onIssuePasswordReset={data.issuePasswordReset}
      />

      {monetizationEnabled && (
        <TeamBillingPanel
          billing={data.billing}
          freeLimit={freeLimit}
          teamLimit={teamLimit}
          teamPrice={teamPrice}
          isOwner={data.isOwner}
          planBusy={data.planBusy}
          planStatus={data.planStatus}
          planError={data.planError}
          onChangePlan={next => void data.changePlan(next)}
        />
      )}

      <TeamMemberDialogs
        members={data.members}
        pendingRemoval={pendingRemoval}
        reassignTo={reassignTo}
        setReassignTo={setReassignTo}
        onCancelRemoval={() => setPendingRemoval(null)}
        onConfirmRemoval={(member, reassignUserId) => data.updateMember(member, undefined, reassignUserId)}
        busy={data.busy}
        resetDialog={data.resetDialog}
        resetCopied={data.resetCopied}
        setResetCopied={data.setResetCopied}
        onCloseReset={() => data.setResetDialog(null)}
      />
    </TeamLayout>
  )
}
