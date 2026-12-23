import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { renameTeam, type Identity } from '../../../apiClient'
import { message } from '../../../GuestAccess'
import type { TeamCache } from '../model/types'
import { useTeamBilling } from './useTeamBilling'
import { useTeamInvites } from './useTeamInvites'
import { useTeamMembers } from './useTeamMembers'

export function useTeamData({
  account,
  cache,
  apiBaseUrl,
  monetizationEnabled,
  freeLimit,
  teamLimit,
  onAccountUpdated,
}: {
  account: Identity
  cache?: TeamCache
  apiBaseUrl?: string
  monetizationEnabled: boolean
  freeLimit: number
  teamLimit: number
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const isOwner = account.role === 'owner'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [renaming, setRenaming] = useState(false)
  const [teamNameInput, setTeamNameInput] = useState(account.team.name)
  const [renameErr, setRenameErr] = useState('')
  const alive = useRef(true)

  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => { setTeamNameInput(account.team.name) }, [account.team.name])

  const run = useCallback(async (action: () => Promise<void>) => {
    if (busyRef.current) return
    busyRef.current = true; setBusy(true); setError('')
    try { await action() } catch (err) { if (alive.current) setError(message(err)) }
    finally { busyRef.current = false; if (alive.current) setBusy(false) }
  }, [])

  const memberState = useTeamMembers({ apiBaseUrl, cache, alive, run })
  const inviteState = useTeamInvites({ isOwner, apiBaseUrl, cache, alive, run, setError })
  const billingState = useTeamBilling({
    account, isOwner, apiBaseUrl, monetizationEnabled, freeLimit, teamLimit, alive, onAccountUpdated,
  })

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
    isOwner, error, busy, renaming, setRenaming, teamNameInput, setTeamNameInput,
    renameErr, setRenameErr, saveTeamName, ...memberState, ...inviteState, ...billingState,
  }
}
