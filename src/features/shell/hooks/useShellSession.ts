import { useCallback, useState, type MutableRefObject } from 'react'
import { expireTeamSession, switchTeam, type Identity } from '../../../apiClient'
import type { Session } from '../../../GuestAccess'
import type { RemoteWarmCache } from '../../../RemoteSlot'
import type { TeamCache } from '../../../Team'
import type { ConfirmRequest, SectionKey } from '../model/types'
import { useShellLogout } from './useShellLogout'

export function useShellSession({
  account,
  apiBaseUrl,
  section,
  remoteWarmCache,
  teamCache,
  audioActive,
  logoutPending,
  setSession,
  navigate,
  showToast,
  request,
}: {
  account: Identity | null
  apiBaseUrl: string
  section: SectionKey
  remoteWarmCache: RemoteWarmCache
  teamCache: TeamCache
  audioActive: MutableRefObject<boolean>
  logoutPending: MutableRefObject<boolean>
  setSession: (next: Session) => void
  navigate: (path: string) => void
  showToast: (text: string) => void
  request: ConfirmRequest
}) {
  const [switchingTeam, setSwitchingTeam] = useState(false)

  const onUnauthorized = useCallback(() => {
    remoteWarmCache.dispose()
    expireTeamSession()
    setSession('login')
  }, [remoteWarmCache, setSession])

  const applyAccountUpdate = useCallback(
    (next: Identity, toastText?: string) => {
      const teamChanged = next.team.id !== account?.team.id
      if (teamChanged) {
        remoteWarmCache.dispose()
      } else {
        teamCache.members = undefined
        teamCache.loadedAt = undefined
      }
      setSession(next)
      if (teamChanged && section === 'team' && next.role === 'viewer') {
        navigate('/meetings')
      }
      if (toastText) showToast(toastText)
    },
    [account?.team.id, navigate, remoteWarmCache, section, setSession, showToast, teamCache],
  )

  const performTeamSwitch = useCallback(
    async (teamId: string) => {
      if (switchingTeam || teamId === account?.team.id) return
      setSwitchingTeam(true)
      try {
        const next = await switchTeam(teamId, apiBaseUrl)
        applyAccountUpdate(next, `Переключено на команду «${next.team.name}»`)
      } catch {
        showToast('Не удалось переключить команду. Повторите попытку.')
      } finally {
        setSwitchingTeam(false)
      }
    },
    [account?.team.id, apiBaseUrl, applyAccountUpdate, showToast, switchingTeam],
  )

  const handleSwitchTeam = useCallback(
    (teamId: string) => {
      if (switchingTeam || teamId === account?.team.id) return
      if (!audioActive.current) {
        void performTeamSwitch(teamId)
        return
      }
      request({
        title: 'Переключить команду без сохранения?',
        description: 'Несохранённая аудиозапись и правки будут потеряны.',
        label: 'Переключить команду',
        onConfirm: () => { void performTeamSwitch(teamId) },
      })
    },
    [account?.team.id, audioActive, performTeamSwitch, request, switchingTeam],
  )

  const { loggingOut, logout } = useShellLogout({
    apiBaseUrl, audioActive, logoutPending, onUnauthorized, showToast, request,
  })

  return { loggingOut, switchingTeam, onUnauthorized, applyAccountUpdate, handleSwitchTeam, logout }
}
