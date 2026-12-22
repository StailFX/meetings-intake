import { Button, Dialog, PasswordField, TextField } from '@replica/ui'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { changePassword, updateProfile, type Identity } from '../apiClient'
import { message } from '../GuestAccess'
import { PasswordRules, passwordError } from '../PasswordRules'
import { DialogStack } from './teamDialogs.styles'

export function ProfilePasswordDialog({
  open,
  account,
  apiBaseUrl,
  onClose,
  onAccountUpdated,
}: {
  open: boolean
  account: Identity
  apiBaseUrl?: string
  onClose: () => void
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

  return (
    <Dialog
      open={open}
      onClose={() => { if (!nameBusy && !pwBusy) onClose() }}
      title="Профиль и пароль"
      description={account.user.email}
      width={480}
    >
      <DialogStack>
        <div className="tm-dialog-section">
          <h3>Имя в командах</h3>
          <p className="tm-dialog-note">Новое имя автоматически обновится на назначенных вам поручениях.</p>
          <form className="tm-dialog-form" noValidate onSubmit={saveName}>
            <TextField
              label="Имя"
              name="displayName"
              value={displayName}
              onChange={e => { setDisplayName(e.target.value); setNameErr(''); setNameMsg('') }}
              maxLength={150}
              required
            />
            {nameErr && <p className="tm-dialog-err" role="alert">{nameErr}</p>}
            {nameMsg && <p className="tm-dialog-ok" role="status">{nameMsg}</p>}
            <div className="tm-dialog-row"><Button type="submit" loading={nameBusy}>Сохранить имя</Button></div>
          </form>
        </div>
        <div className="tm-dialog-section">
          <h3>Смена пароля</h3>
          <form className="tm-dialog-form" noValidate onSubmit={savePassword}>
            <PasswordField
              label="Текущий пароль"
              name="currentPassword"
              value={currentPassword}
              onChange={e => { setCurrentPassword(e.target.value); setPwErr(''); setPwMsg('') }}
              autoComplete="current-password"
              required
            />
            <PasswordField
              label="Новый пароль"
              name="newPassword"
              value={newPassword}
              onChange={e => { setNewPassword(e.target.value); setPwErr(''); setPwMsg('') }}
              hint={<PasswordRules value={newPassword} />}
              autoComplete="new-password"
              required
            />
            {pwErr && <p className="tm-dialog-err" role="alert">{pwErr}</p>}
            {pwMsg && <p className="tm-dialog-ok" role="status">{pwMsg}</p>}
            <div className="tm-dialog-row">
              <Button type="submit" variant="secondary" loading={pwBusy}>Обновить пароль</Button>
            </div>
          </form>
        </div>
      </DialogStack>
    </Dialog>
  )
}
