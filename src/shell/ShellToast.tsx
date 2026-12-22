import { ToastBanner } from './shellStage.styles'

export function ShellToast({ toast, loggingOut }: { toast: string; loggingOut: boolean }) {
  return (
    <>
      {toast && (
        <ToastBanner role="status" className="rs-toast">
          {toast}
        </ToastBanner>
      )}
      {loggingOut && <ToastBanner role="status">Выходим из аккаунта…</ToastBanner>}
    </>
  )
}
