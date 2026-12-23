import type { Member, ResetDialogInfo } from '../model/types'
import { RemoveMemberDialog } from './RemoveMemberDialog'
import { ResetPasswordDialog } from './ResetPasswordDialog'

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
  return (
    <>
      {pendingRemoval && (
        <RemoveMemberDialog
          members={members}
          pendingRemoval={pendingRemoval}
          reassignTo={reassignTo}
          setReassignTo={setReassignTo}
          onCancelRemoval={onCancelRemoval}
          onConfirmRemoval={onConfirmRemoval}
          busy={busy}
        />
      )}
      {resetDialog && (
        <ResetPasswordDialog
          resetDialog={resetDialog}
          resetCopied={resetCopied}
          setResetCopied={setResetCopied}
          onCloseReset={onCloseReset}
        />
      )}
    </>
  )
}
