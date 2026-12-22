import type { Identity } from '../apiClient'
import { CreateTeamDialog } from './CreateTeamDialog'
import { ProfilePasswordDialog } from './ProfilePasswordDialog'

export type AccountDialogKind = 'profile' | 'create-team' | null

export function AccountDialogs({
  account,
  apiBaseUrl,
  activeDialog,
  onClose,
  onAccountUpdated,
}: {
  account: Identity
  apiBaseUrl?: string
  activeDialog: AccountDialogKind
  onClose: () => void
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  return (
    <>
      <CreateTeamDialog
        open={activeDialog === 'create-team'}
        apiBaseUrl={apiBaseUrl}
        onClose={onClose}
        onAccountUpdated={onAccountUpdated}
      />
      <ProfilePasswordDialog
        open={activeDialog === 'profile'}
        account={account}
        apiBaseUrl={apiBaseUrl}
        onClose={onClose}
        onAccountUpdated={onAccountUpdated}
      />
    </>
  )
}
