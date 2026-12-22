import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  apiJson,
  notifyEntity,
  renameTeam,
  type Identity,
  type PasswordResetLink,
  type Role,
} from '../apiClient'
import { message } from '../GuestAccess'
import { HEX_TOKEN_RE, buildPublicLink, type Member, type MembersResponse, type TeamCache } from './teamLinks'
import type { ResetDialogInfo } from './TeamMemberDialogs'
import { useTeamBillingState } from './useTeamBillingState'
import { useTeamInvites } from './useTeamInvites'

export function useTeamData({
  account, cache, apiBaseUrl, monetizationEnabled, freeLimit, teamLimit, onAccountUpdated,
}: {
  account: Identity; cache?: TeamCache; apiBaseUrl?: string; monetizationEnabled: boolean
  freeLimit: number; teamLimit: number; onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const isOwner = account.role === 'owner'
  const [members, setMembers] = useState<Member[] | null>(() => cache?.members ?? null)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [renaming, setRenaming] = useState(false)
  const [teamNameInput, setTeamNameInput] = useState(account.team.name)
  const [renameErr, setRenameErr] = useState('')
  const [resetDialog, setResetDialog] = useState<ResetDialogInfo | null>(null)
  const [resetCopied, setResetCopied] = useState('')
  const alive = useRef(true)

  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => { setTeamNameInput(account.team.name) }, [account.team.name])

  const load = useCallback((usePrewarmed = false) => {
    setLoadError('')
    if (usePrewarmed && cache?.members && !cache.pending && cache.loadedAt && Date.now() - cache.loadedAt < 2000) return
    const promise = usePrewarmed && cache?.pending
      ? cache.pending
      : apiJson<MembersResponse>('/team/members', undefined, apiBaseUrl ? { apiBaseUrl } : undefined).then(data => {
          if (cache) { cache.members = data.members; cache.loadedAt = Date.now() }
          return data.members
        })
    void promise
      .then(list => { if (alive.current) { setMembers(list); setLoadError('') } })
      .catch(err => { if (alive.current) setLoadError(message(err)) })
  }, [apiBaseUrl, cache])

  useEffect(() => { load(true) }, [load])

  const run = useCallback(async (action: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true; setBusy(true); setError('')
    try { await action() } catch (err) { if (alive.current) setError(message(err)) }
    finally { busyRef.current = false; if (alive.current) setBusy(false) }
  }, [])

  const inviteState = useTeamInvites({ isOwner, apiBaseUrl, cache, alive, run, setError })
  const billingState = useTeamBillingState({
    account, isOwner, apiBaseUrl, monetizationEnabled, freeLimit, teamLimit, alive, onAccountUpdated,
  })

  function updateMember(member: Member, next?: Role, reassignUserId?: string) {
    void run(async () => {
      const query = !next && reassignUserId ? `?reassignToUserId=${encodeURIComponent(reassignUserId)}` : ''
      const result = await apiJson<MembersResponse>(
        `/team/members/${encodeURIComponent(member.id)}${query}`,
        next ? { role: next } : undefined,
        { ...(apiBaseUrl ? { apiBaseUrl } : {}), method: next ? 'PATCH' : 'DELETE' },
      )
      if (!alive.current) return
      if (cache) { cache.members = result.members; cache.loadedAt = Date.now() }
      setMembers(result.members)
      if (!next && (result.reassignedTasks ?? 0) > 0) notifyEntity('task')
    })
  }

  function issuePasswordReset(member: Member) {
    setResetCopied('')
    void run(async () => {
      const data = await apiJson<PasswordResetLink>(`/team/members/${encodeURIComponent(member.id)}/password-reset`, {}, apiBaseUrl ? { apiBaseUrl } : undefined)
      if (typeof data?.token !== 'string' || !HEX_TOKEN_RE.test(data.token)) {
        throw new Error('Сервер вернул некорректный токен сброса пароля.')
      }
      if (!alive.current) return
      setResetDialog({ userName: data.userName || member.name, email: data.email || member.email, url: buildPublicLink('reset-password', data.token), expiresAt: data.expiresAt })
    })
  }

  async function saveTeamName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || busyRef.current) return
    const trimmed = teamNameInput.trim()
    if (!trimmed) { setRenameErr('Введите название команды.'); return }
    busyRef.current = true; setBusy(true); setRenameErr('')
    try {
      const updated = await renameTeam(trimmed, apiBaseUrl)
      if (!alive.current) return
      setRenaming(false)
      onAccountUpdated?.(updated, `Команда переименована в «${updated.team.name}»`)
    } catch (err) { if (alive.current) setRenameErr(message(err)) }
    finally { busyRef.current = false; if (alive.current) setBusy(false) }
  }

  return {
    isOwner, members, loadError, error, busy, renaming, setRenaming, teamNameInput, setTeamNameInput,
    renameErr, setRenameErr, resetDialog, setResetDialog, resetCopied, setResetCopied,
    load, updateMember, issuePasswordReset, saveTeamName, ...inviteState, ...billingState,
  }
}
