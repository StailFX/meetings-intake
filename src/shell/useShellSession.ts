import { useCallback, useState, type MutableRefObject } from 'react'
import { apiJson, expireTeamSession, switchTeam, type Identity } from '../apiClient'
import type { Session } from '../GuestAccess'
import type { RemoteWarmCache } from '../RemoteSlot'
import type { TeamCache } from '../Team'
import type { SectionKey } from './types'

type ConfirmRequest = (opts: {
  title: string
  description: string
  label: string
  onConfirm: () => void
}) => void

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
  const [loggingOut, setLoggingOut] = useState(false)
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

  const endSession = useCallback(async () => {
    if (logoutPending.current) return
    logoutPending.current = true
    setLoggingOut(true)
    try {
      await apiJson('/auth/logout', {}, { apiBaseUrl })
      onUnauthorized()
    } catch (error) {
      if ((error as { status?: number })?.status === 401) {
        onUnauthorized()
      } else {
        showToast('Не удалось выйти. Повторите попытку.')
      }
    } finally {
      logoutPending.current = false
      setLoggingOut(false)
    }
  }, [apiBaseUrl, logoutPending, onUnauthorized, showToast])

  const logout = useCallback(() => {
    if (logoutPending.current) return
    if (!audioActive.current) return void endSession()
    // Opening the modal closes the profile menu. Restore focus to its persistent trigger.
    const trigger = document.activeElement?.closest('.rs-mobile-role, .rs-top-controls')
      ?.querySelector<HTMLElement>('button[aria-expanded="true"]')
    trigger?.focus()
    request({
      title: 'Выйти из аккаунта?',
      description: 'Несохранённая аудиозапись и правки будут потеряны.',
      label: 'Выйти без сохранения',
      onConfirm: endSession,
    })
  }, [audioActive, endSession, logoutPending, request])

  return { loggingOut, switchingTeam, onUnauthorized, applyAccountUpdate, handleSwitchTeam, logout }
}
