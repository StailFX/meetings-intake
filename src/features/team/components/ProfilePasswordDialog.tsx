import { Button, Dialog, PasswordField, TextField } from '@replica/ui'
import type { Identity } from '../../../apiClient'
import { PasswordRules } from '../../../PasswordRules'
import { useProfilePasswordForm } from '../hooks/useProfilePasswordForm'
import { DialogStack } from '../styles/dialogs'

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
  const form = useProfilePasswordForm({ open, account, apiBaseUrl, onAccountUpdated })

  return (
    <Dialog
      open={open}
      onClose={() => { if (!form.nameBusy && !form.pwBusy) onClose() }}
      title="Профиль и пароль"
      description={account.user.email}
      width={480}
    >
      <DialogStack>
        <div className="tm-dialog-section">
          <h3>Имя в командах</h3>
          <p className="tm-dialog-note">Новое имя автоматически обновится на назначенных вам поручениях.</p>
          <form className="tm-dialog-form" noValidate onSubmit={form.saveName}>
            <TextField
              label="Имя"
              name="displayName"
              value={form.displayName}
              onChange={e => { form.setDisplayName(e.target.value); form.setNameErr(''); form.setNameMsg('') }}
              maxLength={150}
              required
            />
            {form.nameErr && <p className="tm-dialog-err" role="alert">{form.nameErr}</p>}
            {form.nameMsg && <p className="tm-dialog-ok" role="status">{form.nameMsg}</p>}
            <div className="tm-dialog-row"><Button type="submit" loading={form.nameBusy}>Сохранить имя</Button></div>
          </form>
        </div>
        <div className="tm-dialog-section">
          <h3>Смена пароля</h3>
          <form className="tm-dialog-form" noValidate onSubmit={form.savePassword}>
            <PasswordField
              label="Текущий пароль"
              name="currentPassword"
              value={form.currentPassword}
              onChange={e => { form.setCurrentPassword(e.target.value); form.setPwErr(''); form.setPwMsg('') }}
              autoComplete="current-password"
              required
            />
            <PasswordField
              label="Новый пароль"
              name="newPassword"
              value={form.newPassword}
              onChange={e => { form.setNewPassword(e.target.value); form.setPwErr(''); form.setPwMsg('') }}
              hint={<PasswordRules value={form.newPassword} />}
              autoComplete="new-password"
              required
            />
            {form.pwErr && <p className="tm-dialog-err" role="alert">{form.pwErr}</p>}
            {form.pwMsg && <p className="tm-dialog-ok" role="status">{form.pwMsg}</p>}
            <div className="tm-dialog-row">
              <Button type="submit" variant="secondary" loading={form.pwBusy}>Обновить пароль</Button>
            </div>
          </form>
        </div>
      </DialogStack>
    </Dialog>
  )
}
