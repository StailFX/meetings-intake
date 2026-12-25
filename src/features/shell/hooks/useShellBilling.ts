import { useEffect, useMemo, useRef } from 'react'
import { getTeamBilling, type ApiServices, type Identity } from '../../../apiClient'
import type { Session } from '../../../GuestAccess'
import { configuredApp, sandbox } from '../../../releaseRuntime'
import type { ShellBilling } from '../model/types'

export function useShellBilling({
  account,
  apiBaseUrl,
  monetizationEnabled,
  services,
  setSession,
}: {
  account: Identity | null
  apiBaseUrl: string
  monetizationEnabled: boolean
  services: ApiServices
  setSession: (next: Session) => void
}): ShellBilling | undefined {
  const defaultFreeLimit = configuredApp.freeLimit ?? 3
  const defaultTeamLimit = configuredApp.teamLimit ?? 30

  const billing = useMemo<ShellBilling | undefined>(
    () =>
      account?.team.plan
        ? {
            plan: account.team.plan,
            monthlyRunsUsed: account.team.monthlyRunsUsed ?? 0,
            monthlyRunsLimit:
              account.team.monthlyRunsLimit ?? (account.team.plan === 'free' ? defaultFreeLimit : defaultTeamLimit),
          }
        : undefined,
    [account?.team.plan, account?.team.monthlyRunsUsed, account?.team.monthlyRunsLimit, defaultFreeLimit, defaultTeamLimit],
  )

  const accountRef = useRef(account)
  accountRef.current = account
  const accountTeamId = account?.team.id

  useEffect(() => {
    if (!accountTeamId || sandbox || !monetizationEnabled) return
    let active = true
    const teamId = accountTeamId
    const unsubscribe = services.subscribe('run', () => {
      void getTeamBilling(apiBaseUrl).then(fresh => {
        const current = accountRef.current
        if (!active || !fresh || !current || current.team.id !== teamId) return
        if (
          current.team.plan === fresh.plan &&
          current.team.monthlyRunsUsed === fresh.monthlyRunsUsed &&
          current.team.monthlyRunsLimit === fresh.monthlyRunsLimit
        ) {
          return
        }
        setSession({
          ...current,
          team: {
            ...current.team,
            plan: fresh.plan,
            monthlyRunsUsed: fresh.monthlyRunsUsed,
            monthlyRunsLimit: fresh.monthlyRunsLimit,
          },
        })
      })
    })
    return () => {
      active = false
      unsubscribe()
    }
  }, [accountTeamId, apiBaseUrl, monetizationEnabled, services, setSession])

  return billing
}
