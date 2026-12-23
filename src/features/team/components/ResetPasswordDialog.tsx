import { Button, Dialog, TextField } from '@replica/ui'
import { copyText } from '../model/links'
import type { ResetDialogInfo } from '../model/types'
import { DialogStack } from '../styles/dialogs'

export function ResetPasswordDialog({
  resetDialog,
  resetCopied,
  setResetCopied,
  onCloseReset,
}: {
  resetDialog: ResetDialogInfo
  resetCopied: string
  setResetCopied: (msg: string) => void
  onCloseReset: () => void
}) {
  return (
    <Dialog
      open
      onClose={onCloseReset}
      title={`Сброс пароля: ${resetDialog.userName}`}
      description={`Одноразовая ссылка для ${resetDialog.email}. Действует 1 час.`}
      width={520}
      footer={<Button variant="secondary" onClick={onCloseReset}>Готово</Button>}
    >
      <DialogStack>
        <p className="tm-dialog-note">
          Никому не передавайте эту ссылку. После установки нового пароля все прежние сессии будут завершены.
        </p>
        <TextField
          label="Ссылка для сброса пароля"
          readOnly
          value={resetDialog.url}
          onFocus={e => e.currentTarget.select()}
        />
        <div className="tm-link-actions">
          <Button type="button" variant="secondary" onClick={() => void copyText(resetDialog.url, setResetCopied)}>
            Скопировать ссылку
          </Button>
          {resetCopied && <p className="tm-dialog-ok" role="status">{resetCopied}</p>}
        </div>
      </DialogStack>
    </Dialog>
  )
}
