import { Button, Dialog, Select } from '@replica/ui'
import { pluralTasks } from '../model/links'
import { ROLE_LABELS, type Member } from '../model/types'
import { DialogStack } from '../styles/dialogs'

export function RemoveMemberDialog({
  members,
  pendingRemoval,
  reassignTo,
  setReassignTo,
  onCancelRemoval,
  onConfirmRemoval,
  busy,
}: {
  members: Member[] | null
  pendingRemoval: Member
  reassignTo: string
  setReassignTo: (id: string) => void
  onCancelRemoval: () => void
  onConfirmRemoval: (member: Member, reassignUserId?: string) => void
  busy: boolean
}) {
  const reassignOptions = members
    ? [
        { value: '', label: 'Оставить без переназначения' },
        ...members
          .filter(m => m.id !== pendingRemoval.id && m.role !== 'viewer')
          .map(m => ({ value: m.id, label: `${m.name} (${ROLE_LABELS[m.role]})` })),
      ]
    : []

  return (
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
  )
}
