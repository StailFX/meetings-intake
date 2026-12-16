import { Button } from '@replica/ui'
import styled from '@emotion/styled'
import { useLayoutEffect, useRef, useState } from 'react'
import { resolveTheme, shimmerKeyframes, viewEnterKeyframes } from './theme'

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

const DEVELOP_SESSION_BUILD = String(Date.now())

const RemoteWrap = styled.div`
  min-width: 0;
`

export const LoadingCard = styled.div`
  @media (prefers-reduced-motion: no-preference) {
    animation: ${viewEnterKeyframes} 280ms cubic-bezier(0.22, 0.61, 0.26, 1) 160ms both;
  }
  min-width: 0;
  padding-block: 16px;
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
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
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

type RemoteServicesLike = Record<string, unknown> & {
  subscribe?: (entity: string, fn: () => void) => () => void
}

type PaneActivity = {
  active: boolean
  dirtyAll: boolean
  dirtyEntities: Set<string>
  subscribers: Map<string, Set<() => void>>
  readCache: Map<string, unknown>
}

type RemoteWarmEntry = {
  signature: string
  outlet: HTMLDivElement
  controller: AbortController
  mounted?: MountedRemote
  ready: boolean
  activity: PaneActivity
  callbacks: {
    navigate?: (...args: unknown[]) => unknown
    onUnauthorized?: (...args: unknown[]) => unknown
    onChanged?: (...args: unknown[]) => unknown
  }
}

export type RemoteWarmCache = {
  entries: Map<string, RemoteWarmEntry>
  evict(slot: string): void
  dispose(): void
}

function disposeWarmEntry(entry: RemoteWarmEntry) {
  entry.activity.active = false
  entry.activity.dirtyAll = false
  entry.activity.dirtyEntities.clear()
  entry.activity.subscribers.clear()
  entry.activity.readCache.clear()
  entry.controller.abort()
  const current = entry.mounted
  entry.mounted = undefined
  if (current) {
    void Promise.resolve(current.unmount()).catch(() => {})
  }
  entry.outlet.remove()
}

export function createRemoteWarmCache(): RemoteWarmCache {
  const entries = new Map<string, RemoteWarmEntry>()
  return {
    entries,
    evict(slot: string) {
      const existing = entries.get(slot)
      if (!existing) return
      entries.delete(slot)
      disposeWarmEntry(existing)
    },
    dispose() {
      const snapshot = Array.from(entries.values())
      entries.clear()
      for (const entry of snapshot) {
        disposeWarmEntry(entry)
      }
    },
  }
}

const CACHED_READ_METHODS = new Set([
  'listMeetings',
  'listTasks',
  'listQuestions',
  'listAgendas',
  'listSourceMeetings',
  'getSource',
])

function createVisibilityAwareServices(raw: unknown, activity: PaneActivity): unknown {
  if (!raw || typeof raw !== 'object') return raw
  const source = raw as RemoteServicesLike
  const wrapped: Record<string, unknown> = { ...source }

  if (typeof source.subscribe === 'function') {
    const rawSubscribe = source.subscribe.bind(source)
    wrapped.subscribe = (entity: string, fn: () => void) => {
      let set = activity.subscribers.get(entity)
      if (!set) {
        set = new Set()
        activity.subscribers.set(entity, set)
      }
      set.add(fn)
      const listener = () => {
        if (activity.active) {
          fn()
        } else {
          activity.dirtyEntities.add(entity)
        }
      }
      const unsub = rawSubscribe(entity, listener)
      return () => {
        activity.subscribers.get(entity)?.delete(fn)
        unsub()
      }
    }
  }

  for (const name of CACHED_READ_METHODS) {
    const method = source[name]
    if (typeof method !== 'function') continue
    const bound = (method as (...args: unknown[]) => unknown).bind(source)
    wrapped[name] = (...args: unknown[]) => {
      let cacheKey = name
      try {
        cacheKey = `${name}:${JSON.stringify(args)}`
      } catch {
        cacheKey = name
      }
      if (!activity.active && activity.readCache.has(cacheKey)) {
        activity.dirtyAll = true
        return Promise.resolve(activity.readCache.get(cacheKey))
      }
      const result = bound(...args)
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        return (result as Promise<unknown>).then((value) => {
          activity.readCache.set(cacheKey, value)
          return value
        })
      }
      return result
    }
  }

  return wrapped
}

function flushDirtySubscribers(activity: PaneActivity) {
  if (!activity.dirtyAll && activity.dirtyEntities.size === 0) return
  const callbacks = new Set<() => void>()
  if (activity.dirtyAll) {
    for (const set of activity.subscribers.values()) {
      for (const fn of set) callbacks.add(fn)
    }
  } else {
    for (const entity of activity.dirtyEntities) {
      const set = activity.subscribers.get(entity)
      if (!set) continue
      for (const fn of set) callbacks.add(fn)
    }
  }
  activity.dirtyAll = false
  activity.dirtyEntities.clear()
  if (callbacks.size === 0) return
  queueMicrotask(() => {
    if (!activity.active) {
      activity.dirtyAll = true
      return
    }
    for (const fn of callbacks) fn()
  })
}

function syncEntryCallbacks(entry: RemoteWarmEntry, context: Record<string, unknown>) {
  entry.callbacks.navigate = typeof context.navigate === 'function'
    ? (context.navigate as (...args: unknown[]) => unknown)
    : undefined
  entry.callbacks.onUnauthorized = typeof context.onUnauthorized === 'function'
    ? (context.onUnauthorized as (...args: unknown[]) => unknown)
    : undefined
  entry.callbacks.onChanged = typeof context.onChanged === 'function'
    ? (context.onChanged as (...args: unknown[]) => unknown)
    : undefined
}

export function RemoteSlot({
  url,
  title,
  context,
  mountKey,
  warmCache,
  cacheSlot,
}: {
  url: string
  title: string
  context: Record<string, unknown>
  mountKey: string
  warmCache?: RemoteWarmCache
  cacheSlot?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const signature = `${url}\0${mountKey}`
  const hasInitialWarmHit = Boolean(
    warmCache &&
    cacheSlot &&
    warmCache.entries.get(cacheSlot)?.signature === signature &&
    warmCache.entries.get(cacheSlot)?.ready,
  )
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(hasInitialWarmHit ? 'ready' : 'loading')
  const [errorText, setErrorText] = useState('')
  const [retryToken, setRetryToken] = useState(0)
  const latestContext = useRef(context)
  latestContext.current = context

  useLayoutEffect(() => {
    const host = containerRef.current
    if (!host) return

    const canWarm = Boolean(warmCache && cacheSlot)
    const existing = canWarm && retryToken === 0 ? warmCache!.entries.get(cacheSlot!) : undefined
    if (existing && existing.signature === signature && existing.ready) {
      syncEntryCallbacks(existing, latestContext.current)
      existing.activity.active = true
      host.replaceChildren(existing.outlet)
      setErrorText('')
      setStatus('ready')
      flushDirtySubscribers(existing.activity)
      return () => {
        existing.activity.active = false
        existing.outlet.remove()
      }
    }

    if (canWarm && warmCache!.entries.has(cacheSlot!)) {
      warmCache!.evict(cacheSlot!)
    }

    // A delayed remote must only ever own its own mount element.
    const outlet = document.createElement('div')
    host.replaceChildren(outlet)
    const controller = new AbortController()
    const activity: PaneActivity = {
      active: true,
      dirtyAll: false,
      dirtyEntities: new Set(),
      subscribers: new Map(),
      readCache: new Map(),
    }
    const entry: RemoteWarmEntry = {
      signature,
      outlet,
      controller,
      ready: false,
      activity,
      callbacks: {},
    }
    syncEntryCallbacks(entry, latestContext.current)
    let parked = false

    setStatus('loading')
    setErrorText('')

    const remote = new URL(url, window.location.origin)
    const moduleName = /^\/meetings-(board|protocol|followup)\/develop\/index\.js$/.exec(remote.pathname)?.[1]
    if (remote.origin === 'https://static.brojs.ru' && moduleName && !remote.searchParams.has('build')) {
      remote.searchParams.set(
        'build',
        retryToken > 0 ? `${DEVELOP_SESSION_BUILD}.${retryToken}` : DEVELOP_SESSION_BUILD,
      )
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
      const rawContext = latestContext.current
      const mountContext: Record<string, unknown> = {
        ...rawContext,
        signal: controller.signal,
      }
      if (canWarm) {
        if ('services' in rawContext) {
          mountContext.services = createVisibilityAwareServices(rawContext.services, activity)
        }
        if (typeof rawContext.navigate === 'function') {
          mountContext.navigate = (...args: unknown[]) => entry.callbacks.navigate?.(...args)
        }
        if (typeof rawContext.onUnauthorized === 'function') {
          mountContext.onUnauthorized = (...args: unknown[]) => entry.callbacks.onUnauthorized?.(...args)
        }
        if (typeof rawContext.onChanged === 'function') {
          mountContext.onChanged = (...args: unknown[]) => entry.callbacks.onChanged?.(...args)
        }
      }
      const handle = await mod.mount(outlet, mountContext)
      if (controller.signal.aborted) {
        await handle?.unmount?.()
        return
      }
      entry.mounted = handle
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
        entry.ready = true
        if (canWarm && !parked) {
          warmCache!.entries.set(cacheSlot!, entry)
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
      if (canWarm && entry.ready && warmCache!.entries.get(cacheSlot!) === entry) {
        parked = true
        entry.activity.active = false
        entry.outlet.remove()
        return
      }
      disposeWarmEntry(entry)
    }
  }, [url, title, mountKey, retryToken, warmCache, cacheSlot, signature])

  return (
    <RemoteWrap className="rs-remote-wrap">
      {status === 'loading' && (
        <LoadingCard role="status" className="rs-loading" aria-busy="true">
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
          <Button
            type="button"
            onClick={() => setRetryToken((n) => n + 1)}
          >
            Повторить загрузку
          </Button>
        </ErrorCard>
      )}
      <div ref={containerRef} hidden={status !== 'ready'} />
    </RemoteWrap>
  )
}
