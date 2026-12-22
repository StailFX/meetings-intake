import { Button, Dialog, Select, TextField } from '@replica/ui'
import { DialogStack } from './teamDialogs.styles'
import { ROLE_LABELS, copyText, pluralTasks, type Member } from './teamLinks'

export type ResetDialogInfo = {
  userName: string
  email: string
  url: string
  expiresAt: string
}

export function TeamMemberDialogs({
  members,
  pendingRemoval,
  reassignTo,
  setReassignTo,
  onCancelRemoval,
  onConfirmRemoval,
  busy,
  resetDialog,
  resetCopied,
  setResetCopied,
  onCloseReset,
}: {
  members: Member[] | null
  pendingRemoval: Member | null
  reassignTo: string
  setReassignTo: (id: string) => void
  onCancelRemoval: () => void
  onConfirmRemoval: (member: Member, reassignUserId?: string) => void
  busy: boolean
  resetDialog: ResetDialogInfo | null
  resetCopied: string
  setResetCopied: (msg: string) => void
  onCloseReset: () => void
}) {
  const reassignOptions = pendingRemoval && members
    ? [
        { value: '', label: 'Оставить без переназначения' },
        ...members
          .filter(m => m.id !== pendingRemoval.id && m.role !== 'viewer')
          .map(m => ({ value: m.id, label: `${m.name} (${ROLE_LABELS[m.role]})` })),
      ]
    : []

  return (
    <>
      {pendingRemoval && (
        <Dialog
          open
          role="alertdialog"
          onClose={onCancelRemoval}
          title={`Удалить участника «${pendingRemoval.name}» из команды?`}
          footer={
            <>
              <Button data-autofocus variant="secondary" onClick={onCancelRemoval}>Отмена</Button>
              <Button
                variant="danger"
                disabled={busy}
                onClick={() => {
                  const target = pendingRemoval
                  const nextAssignee = reassignTo || undefined
                  onCancelRemoval()
                  onConfirmRemoval(target, nextAssignee)
                }}
              >
                Удалить
              </Button>
            </>
          }
        >
          {typeof pendingRemoval.openTaskCount === 'number' && pendingRemoval.openTaskCount > 0 ? (
            <DialogStack>
              <p className="tm-dialog-warn">
                У участника {pluralTasks(pendingRemoval.openTaskCount)}. Вы можете сразу переназначить их другому участнику команды.
              </p>
              {reassignOptions.length > 1 && (
                <Select
                  label="Переназначить открытые поручения"
                  options={reassignOptions}
                  value={reassignTo}
                  onChange={setReassignTo}
                />
              )}
            </DialogStack>
          ) : null}
        </Dialog>
      )}

      {resetDialog && (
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
      )}
    </>
  )
}
