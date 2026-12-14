import { Button, Dialog } from '@replica/ui'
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

  function confirm() {
    if (!action || pending.current !== action) return
    close()
    action.onConfirm()
  }

  const dialog = action && <Dialog open role="alertdialog" onClose={close}
    title={action.title} description={action.description}
    footer={<>
      <Button type="button" data-autofocus variant="secondary" onClick={close}>Остаться</Button>
      <Button type="button" variant="danger" onClick={confirm}>{action.label}</Button>
    </>}
  />
  return { request: parent ?? request, dialog, close }
}
