import { useCallback, useState, type MutableRefObject } from 'react'
import { apiJson } from '../../../apiClient'
import type { ConfirmRequest } from '../model/types'

export function useShellLogout({
  apiBaseUrl,
  audioActive,
  logoutPending,
  onUnauthorized,
  showToast,
  request,
}: {
  apiBaseUrl: string
  audioActive: MutableRefObject<boolean>
  logoutPending: MutableRefObject<boolean>
  onUnauthorized: () => void
  showToast: (text: string) => void
  request: ConfirmRequest
}) {
  const [loggingOut, setLoggingOut] = useState(false)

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

  return { loggingOut, logout }
}
