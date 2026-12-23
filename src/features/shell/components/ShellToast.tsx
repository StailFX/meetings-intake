import { ToastBanner } from '../styles/stageCards'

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
