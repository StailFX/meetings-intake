import styled from '@emotion/styled'
import { useLayoutEffect, useRef, useState } from 'react'
import { resolveTheme, shimmerKeyframes } from './theme'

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

const RemoteWrap = styled.div`
  min-width: 0;
`

export const LoadingCard = styled.div`
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 22px;
  min-width: 0;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
  display: grid;
  gap: 16px;
`

const ErrorCard = styled.div`
  background: #fff8f6;
  border: 1px solid #d6968a;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 22px;
  min-width: 0;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  h2 {
    margin: 0 0 8px;
    color: ${({ theme }) => resolveTheme(theme).red};
  }
`

const SkeletonHead = styled.div`
  display: grid;
  gap: 10px;
`

const SkeletonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
`

export const SkeletonBar = styled.div<{ $width?: string; $height?: string; $radius?: string }>`
  width: ${({ $width }) => $width ?? '100%'};
  height: ${({ $height }) => $height ?? '16px'};
  border-radius: ${({ $radius }) => $radius ?? '10px'};
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none !important;
  }
`

const LoadingLabel = styled.p`
  margin: 0;
  font-size: 13px;
  color: ${({ theme }) => resolveTheme(theme).muted};
`

const RetryButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 9px 16px;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.md};
  border: 1.5px solid ${({ theme }) => resolveTheme(theme).pine};
  background: ${({ theme }) => resolveTheme(theme).pine};
  color: #fff;
  font: inherit;
  font-size: 13.5px;
  font-weight: 630;
  cursor: pointer;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ${({ theme }) => resolveTheme(theme).motion.ease},
    box-shadow 0.16s ease;

  &:hover:not(:disabled) {
    background: ${({ theme }) => resolveTheme(theme).pineHover};
    border-color: ${({ theme }) => resolveTheme(theme).pineHover};
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  &:active:not(:disabled) {
    transform: scale(0.985);
  }
`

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

  useLayoutEffect(() => {
    const host = containerRef.current
    if (!host) return
    // A delayed remote must only ever own its own mount element.
    const outlet = document.createElement('div')
    host.appendChild(outlet)
    const controller = new AbortController()
    let mounted: MountedRemote | undefined
    setStatus('loading')
    setErrorText('')

    const remote = new URL(url, window.location.origin)
    const moduleName = /^\/meetings-(board|protocol|followup)\/develop\/index\.js$/.exec(remote.pathname)?.[1]
    if (remote.origin === 'https://static.brojs.ru' && moduleName) {
      remote.searchParams.set('build', moduleName === 'protocol' ? '20261213.3' : '20261212.5')
    }
    const resolvedUrl = remote.href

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
      // A remote may resolve mount() before React commits its first frame.
      // Keep just one loader visible until the initial data or an error arrives.
      const signal = controller.signal
      const observer = new MutationObserver(checkContent)
      const timeout = window.setTimeout(reveal, 10000)
      function dispose() {
        observer.disconnect()
        window.clearTimeout(timeout)
        signal.removeEventListener('abort', dispose)
      }
      function reveal() {
        dispose()
        if (signal.aborted) return
        if (!outlet.hasChildNodes()) {
          setErrorText('Раздел не показал содержимое. Попробуйте загрузить его ещё раз.')
          setStatus('error')
          return
        }
        setStatus('ready')
      }
      function checkContent() {
        if (outlet.hasChildNodes() && !outlet.querySelector('[role="status"][aria-busy="true"], .rb-skeleton-grid')) {
          reveal()
        }
      }
      signal.addEventListener('abort', dispose, { once: true })
      observer.observe(outlet, { childList: true, subtree: true, attributeFilter: ['aria-busy'] })
      checkContent()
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
    <RemoteWrap className="rs-remote-wrap">
      {status === 'loading' && (
        <LoadingCard role="status" className="rs-card rs-loading" aria-busy="true">
          <SkeletonHead className="rs-skel-head">
            <SkeletonBar className="rs-skeleton rs-skel-eyebrow" $width="110px" $height="14px" $radius="999px" />
            <SkeletonBar className="rs-skeleton rs-skel-title" $width="58%" $height="28px" />
          </SkeletonHead>
          <SkeletonGrid className="rs-skel-grid">
            <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="110px" $radius="12px" />
            <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="110px" $radius="12px" />
          </SkeletonGrid>
          <LoadingLabel className="rs-muted rs-loading-label">Загружаем раздел «{title}»…</LoadingLabel>
        </LoadingCard>
      )}
      {status === 'error' && (
        <ErrorCard role="alert" className="rs-card rs-error">
          <h2>Раздел «{title}» временно недоступен</h2>
          <p>{errorText}</p>
          <RetryButton
            type="button"
            className="rs-btn"
            onClick={() => setRetryToken((n) => n + 1)}
          >
            Повторить загрузку
          </RetryButton>
        </ErrorCard>
      )}
      <div ref={containerRef} hidden={status !== 'ready'} />
    </RemoteWrap>
  )
}
