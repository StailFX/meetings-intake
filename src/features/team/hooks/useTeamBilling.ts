import { useEffect, useState, type MutableRefObject } from 'react'
import { getTeamBilling, updateTeamPlan, type Identity, type TeamBilling, type TeamPlan } from '../../../apiClient'
import { message } from '../../../GuestAccess'

export function useTeamBilling({
  account,
  isOwner,
  apiBaseUrl,
  monetizationEnabled,
  freeLimit,
  teamLimit,
  alive,
  onAccountUpdated,
}: {
  account: Identity
  isOwner: boolean
  apiBaseUrl?: string
  monetizationEnabled: boolean
  freeLimit: number
  teamLimit: number
  alive: MutableRefObject<boolean>
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const initialPlan: TeamPlan = account.team.plan === 'free' ? 'free' : 'team'
  const [billing, setBilling] = useState<TeamBilling>(() => ({
    plan: initialPlan,
    monthlyRunsUsed: account.team.monthlyRunsUsed ?? 0,
    monthlyRunsLimit: account.team.monthlyRunsLimit ?? (initialPlan === 'free' ? freeLimit : teamLimit),
  }))
  const [planBusy, setPlanBusy] = useState(false)
  const [planError, setPlanError] = useState('')
  const [planStatus, setPlanStatus] = useState('')

  useEffect(() => {
    const nextPlan: TeamPlan = account.team.plan === 'free' ? 'free' : 'team'
    setBilling(prev => ({
      plan: account.team.plan ?? prev.plan,
      monthlyRunsUsed: account.team.monthlyRunsUsed ?? prev.monthlyRunsUsed,
      monthlyRunsLimit: account.team.monthlyRunsLimit ?? (nextPlan === 'free' ? freeLimit : teamLimit),
    }))
  }, [account.team.plan, account.team.monthlyRunsUsed, account.team.monthlyRunsLimit, freeLimit, teamLimit])

  useEffect(() => {
    if (!monetizationEnabled) return
    let cancelled = false
    void getTeamBilling(apiBaseUrl).then(data => {
      if (!cancelled && alive.current && data) setBilling(data)
    })
    return () => { cancelled = true }
  }, [account.team.id, alive, apiBaseUrl, monetizationEnabled])

  async function changePlan(nextPlan: TeamPlan) {
    if (!isOwner || planBusy || billing.plan === nextPlan) return
    setPlanBusy(true)
    setPlanError('')
    setPlanStatus('')
    try {
      const updated = await updateTeamPlan(nextPlan, apiBaseUrl)
      if (!alive.current) return
      const resolvedPlan: TeamPlan = updated.team.plan === 'free' ? 'free' : 'team'
      setBilling({
        plan: resolvedPlan,
        monthlyRunsUsed: updated.team.monthlyRunsUsed ?? billing.monthlyRunsUsed,
        monthlyRunsLimit: updated.team.monthlyRunsLimit ?? (resolvedPlan === 'free' ? freeLimit : teamLimit),
      })
      const label = resolvedPlan === 'team' ? 'Team' : 'Free'
      setPlanStatus(`Тариф переключён на ${label}.`)
      onAccountUpdated?.(updated, `Тариф команды изменён на ${label}`)
    } catch (err) {
      if (alive.current) setPlanError(message(err))
    } finally {
      if (alive.current) setPlanBusy(false)
    }
  }

  return { billing, planBusy, planError, planStatus, changePlan }
}
