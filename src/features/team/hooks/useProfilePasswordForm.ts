import { useEffect, useRef, useState, type FormEvent } from 'react'
import { changePassword, updateProfile, type Identity } from '../../../apiClient'
import { message } from '../../../GuestAccess'
import { passwordError } from '../../../PasswordRules'

export function useProfilePasswordForm({
  open,
  account,
  apiBaseUrl,
  onAccountUpdated,
}: {
  open: boolean
  account: Identity
  apiBaseUrl?: string
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const [displayName, setDisplayName] = useState(account.user.name)
  const [nameBusy, setNameBusy] = useState(false)
  const [nameMsg, setNameMsg] = useState('')
  const [nameErr, setNameErr] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')

  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  // D-05: reset fields only on open: false -> true transitions.
  const accountNameRef = useRef(account.user.name)
  accountNameRef.current = account.user.name
  const prevOpenRef = useRef(false)

  useEffect(() => {
    const openedNow = open && !prevOpenRef.current
    prevOpenRef.current = open
    if (!openedNow) return
    setDisplayName(accountNameRef.current)
    setNameMsg(''); setNameErr('')
    setCurrentPassword(''); setNewPassword(''); setPwMsg(''); setPwErr('')
  }, [open])

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = displayName.trim()
    if (!trimmed) { setNameErr('Введите имя.'); return }
    setNameBusy(true); setNameErr(''); setNameMsg('')
    try {
      const { account: updated, syncedTasks } = await updateProfile(trimmed, apiBaseUrl)
      if (!alive.current) return
      const statusText = syncedTasks > 0
        ? `Имя обновлено и синхронизировано на ${syncedTasks} поручениях.`
        : 'Имя обновлено.'
      setDisplayName(updated.user.name)
      setNameMsg(statusText)
      onAccountUpdated?.(updated, statusText)
    } catch (err) {
      if (alive.current) setNameErr(message(err))
    } finally {
      if (alive.current) setNameBusy(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!currentPassword) { setPwErr('Введите текущий пароль.'); return }
    const issue = passwordError(newPassword)
    if (issue) { setPwErr(issue); return }
    setPwBusy(true); setPwErr(''); setPwMsg('')
    try {
      const updated = await changePassword(currentPassword, newPassword, apiBaseUrl)
      if (!alive.current) return
      setCurrentPassword(''); setNewPassword('')
      setPwMsg('Пароль обновлён. Остальные сессии завершены.')
      onAccountUpdated?.(updated, 'Пароль обновлён')
    } catch (err) {
      if (alive.current) setPwErr(message(err))
    } finally {
      if (alive.current) setPwBusy(false)
    }
  }

  return {
    displayName, setDisplayName, nameBusy, nameMsg, setNameMsg, nameErr, setNameErr,
    currentPassword, setCurrentPassword, newPassword, setNewPassword,
    pwBusy, pwMsg, setPwMsg, pwErr, setPwErr, saveName, savePassword,
  }
}
