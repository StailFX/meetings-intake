import { useEffect, useRef, useState } from 'react'

type MountedRemote = { unmount(): void | Promise<void> }
type RemoteModuleV1 = {
  contractVersion: 1
  mount(container: HTMLElement, context: Record<string, unknown>): MountedRemote | Promise<MountedRemote>
}

declare global {
  interface Window {
    System?: {
      import<T = unknown>(url: string): Promise<T>
      delete?: (url: string) => void
      resolve?: (url: string) => string
    }
  }
}

export function RemoteSlot({
  url,
  title,
  context,
  mountKey,
}: {
  url: string
  title: string
  context: Record<string, unknown>
  mountKey: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')
  const [retryToken, setRetryToken] = useState(0)
  const latestContext = useRef(context)
  latestContext.current = context

  useEffect(() => {
    const host = containerRef.current
    if (!host) return
    // A delayed remote must only ever own its own mount element.
    const outlet = document.createElement('div')
    host.appendChild(outlet)
    const controller = new AbortController()
    let mounted: MountedRemote | undefined
    setStatus('loading')
    setErrorText('')

    const resolvedUrl = new URL(url, window.location.origin).href

    async function load() {
      const system = window.System
      if (!system || typeof system.import !== 'function') {
        throw new Error('Не удалось инициализировать загрузчик раздела.')
      }
      const mod = (await system.import(resolvedUrl)) as Partial<RemoteModuleV1>
      if (controller.signal.aborted) return
      if (mod?.contractVersion !== 1 || typeof mod.mount !== 'function') {
        throw new Error(`Модуль «${title}» вернул несовместимую версию контракта.`)
      }
      const handle = await mod.mount(outlet, {
        ...latestContext.current,
        signal: controller.signal,
      })
      if (controller.signal.aborted) {
        await handle?.unmount?.()
        return
      }
      mounted = handle
      setStatus('ready')
    }

    void load().catch((err: unknown) => {
      if (controller.signal.aborted) return
      try {
        const key = window.System?.resolve?.(resolvedUrl) ?? resolvedUrl
        window.System?.delete?.(key)
      } catch {
        /* ignore cache eviction errors */
      }
      setErrorText(err instanceof Error ? err.message : `Не удалось загрузить раздел «${title}».`)
      setStatus('error')
    })

    return () => {
      controller.abort()
      const current = mounted
      mounted = undefined
      if (current) {
        void Promise.resolve(current.unmount()).catch(() => {})
      }
      outlet.remove()
    }
  }, [url, title, mountKey, retryToken])

  return (
    <div className="rs-remote-wrap">
      {status === 'loading' && (
        <div role="status" className="rs-card rs-loading" aria-busy="true">
          <div className="rs-skel-head">
            <div className="rs-skeleton rs-skel-eyebrow" />
            <div className="rs-skeleton rs-skel-title" />
          </div>
          <div className="rs-skel-grid">
            <div className="rs-skeleton rs-skel-block" />
            <div className="rs-skeleton rs-skel-block" />
          </div>
          <p className="rs-muted rs-loading-label">Загружаем раздел «{title}»…</p>
        </div>
      )}
      {status === 'error' && (
        <div role="alert" className="rs-card rs-error">
          <h2>Раздел «{title}» временно недоступен</h2>
          <p>{errorText}</p>
          <button
            type="button"
            className="rs-btn"
            onClick={() => setRetryToken((n) => n + 1)}
          >
            Повторить загрузку
          </button>
        </div>
      )}
      <div ref={containerRef} hidden={status === 'error'} />
    </div>
  )
}
