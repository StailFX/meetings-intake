import { ConfirmDialog } from '@replica/ui'
import { createContext, useCallback, useContext, useRef, useState } from 'react'

type Action = {
  title: string
  description: string
  label: string
  onConfirm: () => void
}

export const ConfirmationContext = createContext<((action: Action) => void) | null>(null)

// Share one decision per shell. Standalone screens can render their own host.
export function useConfirmAction() {
  const parent = useContext(ConfirmationContext)
  const pending = useRef<Action>()
  const [action, setAction] = useState<Action>()
  const request = useCallback((next: Action) => {
    if (pending.current) return
    pending.current = next
    setAction(next)
  }, [])

  const close = useCallback(() => {
    pending.current = undefined
    setAction(undefined)
  }, [])

  function accept() {
    if (!action || pending.current !== action) return
    close()
    action.onConfirm()
  }

  const dialog = action && <ConfirmDialog open onClose={close}
    title={action.title} description={action.description}
    cancelLabel="Остаться" confirmLabel={action.label} onConfirm={accept}
  />
  return { request: parent ?? request, dialog, close }
}
