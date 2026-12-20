import { Button } from '@replica/ui'
import styled from '@emotion/styled'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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

export function resolveRemoteUrl(url: string, retryToken = 0): string {
  const remote = new URL(url, window.location.origin)
  const moduleName = /^\/meetings-(board|protocol|followup)\/develop\/index\.js$/.exec(remote.pathname)?.[1]
  if (remote.origin === 'https://static.brojs.ru' && moduleName && !remote.searchParams.has('build')) {
    remote.searchParams.set(
      'build',
      retryToken > 0 ? `${DEVELOP_SESSION_BUILD}.${retryToken}` : DEVELOP_SESSION_BUILD,
    )
  } else if (retryToken > 0) {
    // SystemJS may refuse to delete an in-flight import.
    remote.searchParams.set('retry', `${DEVELOP_SESSION_BUILD}.${retryToken}`)
  }
  return remote.href
}

export function prefetchRemoteModule(url: string): void {
  const system = window.System
  if (!system || typeof system.import !== 'function') return
  try {
    void system.import(resolveRemoteUrl(url)).catch(() => {})
  } catch {
    /* ignore malformed prefetch urls */
  }
}

const RemoteWrap = styled.div`
  display: grid;
  min-width: 0;

  > .rs-loading,
  > .rs-remote-outlet {
    grid-area: 1 / 1;
    min-width: 0;
  }
`

const RemoteOutlet = styled.div`
  min-width: 0;

  &[data-pending='true'] {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
    max-height: 100vh;
    overflow: hidden;
  }
`

export const LoadingCard = styled.div`
  position: relative;
  min-width: 0;
  padding-block: 0;
  z-index: 2;
  background: ${({ theme }) => resolveTheme(theme).paper};
  opacity: 1;
  transition: opacity 240ms cubic-bezier(0.22, 0.61, 0.26, 1);

  &[data-leaving='true'] {
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const LoadingCardInner = styled.div`
  @media (prefers-reduced-motion: no-preference) {
    animation: ${viewEnterKeyframes} 300ms cubic-bezier(0.22, 0.61, 0.26, 1) both;
  }
  min-width: 0;
  display: grid;
  align-content: start;
  gap: 16px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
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
  gap: 8px;
  margin-bottom: 8px;
`

const SkeletonEyebrow = styled.p`
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  line-height: 1.4;
  text-transform: uppercase;
  color: ${({ theme }) => resolveTheme(theme).muted};
`

const SkeletonHeading = styled.p`
  margin: 0;
  font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
  line-height: 1.12;
  letter-spacing: -0.045em;
  font-weight: 700;
  color: ${({ theme }) => resolveTheme(theme).ink};
`

const SkeletonSubtitle = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => resolveTheme(theme).muted};
`

const SECTION_SKELETON_HEAD: Record<string, { eyebrow: string; heading: string; subtitle?: string }> = {
  protocol: {
    eyebrow: 'Реплика / Разбор встречи',
    heading: 'Протокол встречи',
    subtitle: 'Проверьте поручения, решения и открытые вопросы по словам участников.',
  },
  board: {
    eyebrow: 'Реплика / Исполнение',
    heading: 'Доска поручений',
  },
  followup: {
    eyebrow: 'Реплика / Контроль поручений',
    heading: 'Сводка команды',
  },
}

const SkeletonGrid = styled.div<{ $columns?: number; $asymmetric?: boolean }>`
  display: grid;
  grid-template-columns: ${({ $columns, $asymmetric }) =>
    $asymmetric
      ? 'minmax(0, 1.35fr) minmax(260px, 0.85fr)'
      : $columns === 3
        ? 'repeat(3, minmax(0, 1fr))'
        : 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))'};
  gap: 16px;
  align-items: start;

  @media (max-width: 920px) {
    grid-template-columns: minmax(0, 1fr);
  }
`

const SkeletonStack = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;
`

const SkeletonLane = styled.div`
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  background: #eef2ea;
  border: 1px solid rgba(16, 63, 54, 0.08);
`

const SkeletonCardBox = styled.div`
  display: grid;
  gap: 10px;
  padding: 16px;
  border-radius: 13px;
  background: #ffffff;
  border: 1px solid rgba(16, 63, 54, 0.08);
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
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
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
  error?: string
  attached: boolean
  listeners: Set<() => void>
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

async function unmountQuietly(handle: MountedRemote) {
  try {
    await handle.unmount()
  } catch {
    // A broken remote must not interrupt disposal of the other slots.
  }
}

function disposeWarmEntry(entry: RemoteWarmEntry) {
  entry.attached = false
  entry.listeners?.clear()
  entry.activity.active = false
  entry.activity.dirtyAll = false
  entry.activity.dirtyEntities.clear()
  entry.activity.subscribers.clear()
  entry.activity.readCache.clear()
  entry.controller.abort()
  const current = entry.mounted
  entry.mounted = undefined
  if (current) {
    void unmountQuietly(current)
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

function notifyEntry(entry: RemoteWarmEntry) {
  for (const listener of Array.from(entry.listeners)) {
    listener()
  }
}

function startRemoteEntry({
  url,
  title,
  signature,
  context,
  retryToken,
  canWarm,
  warmCache,
  cacheSlot,
  attached,
}: {
  url: string
  title: string
  signature: string
  context: Record<string, unknown>
  retryToken: number
  canWarm: boolean
  warmCache?: RemoteWarmCache
  cacheSlot?: string
  attached: boolean
}): RemoteWarmEntry {
  // A delayed remote must only ever own its own mount element.
  const outlet = document.createElement('div')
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
    attached,
    listeners: new Set(),
    activity,
    callbacks: {},
  }
  syncEntryCallbacks(entry, context)
  if (canWarm) {
    warmCache!.entries.set(cacheSlot!, entry)
  }

  const resolvedUrl = resolveRemoteUrl(url, retryToken)

  let deadline: number
  function clearDeadline() {
    window.clearTimeout(deadline)
  }
  function armDeadline() {
    clearDeadline()
    deadline = window.setTimeout(() => fail(new Error(`Истекло время загрузки раздела «${title}».`)), 10000)
  }
  controller.signal.addEventListener('abort', clearDeadline, { once: true })

  async function load() {
    armDeadline()
    const system = window.System
    if (!system || typeof system.import !== 'function') {
      throw new Error('Не удалось инициализировать загрузчик раздела.')
    }
    const mod = (await system.import(resolvedUrl)) as Partial<RemoteModuleV1>
    if (controller.signal.aborted) return
    if (mod?.contractVersion !== 1 || typeof mod.mount !== 'function') {
      throw new Error(`Модуль «${title}» вернул несовместимую версию контракта.`)
    }
    const mountContext: Record<string, unknown> = {
      ...context,
      signal: controller.signal,
    }
    if (canWarm) {
      if ('services' in context) {
        mountContext.services = createVisibilityAwareServices(context.services, activity)
      }
      if (typeof context.navigate === 'function') {
        mountContext.navigate = (...args: unknown[]) => entry.callbacks.navigate?.(...args)
      }
      if (typeof context.onUnauthorized === 'function') {
        mountContext.onUnauthorized = (...args: unknown[]) => entry.callbacks.onUnauthorized?.(...args)
      }
      if (typeof context.onChanged === 'function') {
        mountContext.onChanged = (...args: unknown[]) => entry.callbacks.onChanged?.(...args)
      }
    }
    armDeadline()
    const handle = await mod.mount(outlet, mountContext)
    if (controller.signal.aborted) {
      await unmountQuietly(handle)
      return
    }
    entry.mounted = handle
    // A remote may resolve mount() before React commits its first frame.
    // Keep just one loader visible until the initial data or an error arrives.
    const signal = controller.signal
    const observer = new MutationObserver(checkContent)
    armDeadline()
    function dispose() {
      observer.disconnect()
      clearDeadline()
      signal.removeEventListener('abort', dispose)
    }
    function reveal() {
      dispose()
      if (signal.aborted) return
      entry.ready = true
      if (!entry.attached) {
        entry.activity.active = false
      }
      notifyEntry(entry)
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

  function fail(err: unknown) {
    if (controller.signal.aborted) return
    try {
      const key = window.System?.resolve?.(resolvedUrl) ?? resolvedUrl
      window.System?.delete?.(key)
    } catch {
      /* ignore cache eviction errors */
    }
    entry.error = err instanceof Error ? err.message : `Не удалось загрузить раздел «${title}».`
    if (canWarm && warmCache!.entries.get(cacheSlot!) === entry) {
      warmCache!.entries.delete(cacheSlot!)
    }
    notifyEntry(entry)
    disposeWarmEntry(entry)
  }

  void load().catch(fail)
  return entry
}

/**
 * Starts importing and mounting a clicked remote section into its warm cache
 * entry while the previous section fades out, so module JS and its own initial
 * API calls run in parallel with the outgoing transition.
 */
export function prewarmRemoteSlot(
  warmCache: RemoteWarmCache,
  {
    cacheSlot,
    url,
    title,
    mountKey,
    context,
  }: {
    cacheSlot: string
    url: string
    title: string
    mountKey: string
    context: Record<string, unknown>
  },
): void {
  const signature = `${url}\0${mountKey}`
  const existing = warmCache.entries.get(cacheSlot)
  if (existing && existing.signature === signature && !existing.error) {
    syncEntryCallbacks(existing, context)
    return
  }
  if (existing) {
    warmCache.evict(cacheSlot)
  }
  startRemoteEntry({
    url,
    title,
    signature,
    context,
    retryToken: 0,
    canWarm: true,
    warmCache,
    cacheSlot,
    attached: false,
  })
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
  const [loadingLeaving, setLoadingLeaving] = useState(false)
  const [fromLoading, setFromLoading] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [retryToken, setRetryToken] = useState(0)
  const latestContext = useRef(context)
  latestContext.current = context

  useEffect(() => {
    if (!loadingLeaving) return
    const timer = window.setTimeout(() => setLoadingLeaving(false), 270)
    return () => window.clearTimeout(timer)
  }, [loadingLeaving])

  useLayoutEffect(() => {
    const host = containerRef.current
    if (!host) return

    const canWarm = Boolean(warmCache && cacheSlot)
    const existing = canWarm && retryToken === 0 ? warmCache!.entries.get(cacheSlot!) : undefined

    let entry: RemoteWarmEntry
    if (existing && existing.signature === signature && !existing.error) {
      entry = existing
      syncEntryCallbacks(entry, latestContext.current)
      entry.attached = true
      entry.activity.active = true
      host.replaceChildren(entry.outlet)
      if (entry.ready) {
        setErrorText('')
        setLoadingLeaving(false)
        setFromLoading(false)
        setStatus('ready')
        flushDirtySubscribers(entry.activity)
        return () => {
          entry.attached = false
          entry.activity.active = false
          entry.outlet.remove()
        }
      }
      setLoadingLeaving(false)
      setFromLoading(false)
      setStatus('loading')
      setErrorText('')
    } else {
      if (canWarm && warmCache!.entries.has(cacheSlot!)) {
        warmCache!.evict(cacheSlot!)
      }
      setLoadingLeaving(false)
      setFromLoading(false)
      setStatus('loading')
      setErrorText('')
      entry = startRemoteEntry({
        url,
        title,
        signature,
        context: latestContext.current,
        retryToken,
        canWarm,
        warmCache,
        cacheSlot,
        attached: true,
      })
      host.replaceChildren(entry.outlet)
    }

    const onUpdate = () => {
      if (entry.error) {
        setErrorText(entry.error)
        setStatus('error')
        return
      }
      if (entry.ready) {
        const reduced = typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!reduced) {
          setFromLoading(true)
          setLoadingLeaving(true)
        }
        setStatus('ready')
      }
    }
    entry.listeners.add(onUpdate)
    if (entry.ready || entry.error) {
      onUpdate()
    }

    return () => {
      entry.listeners.delete(onUpdate)
      entry.attached = false
      if (canWarm && entry.ready && warmCache!.entries.get(cacheSlot!) === entry) {
        entry.activity.active = false
        entry.outlet.remove()
        return
      }
      if (canWarm && warmCache!.entries.get(cacheSlot!) === entry) {
        warmCache!.entries.delete(cacheSlot!)
      }
      disposeWarmEntry(entry)
    }
  }, [url, title, mountKey, retryToken, warmCache, cacheSlot, signature])

  const showLoading = status === 'loading' || loadingLeaving
  const sectionHead = cacheSlot ? SECTION_SKELETON_HEAD[cacheSlot] : undefined

  return (
    <RemoteWrap className="rs-remote-wrap">
      {showLoading && (
        <LoadingCard
          data-leaving={loadingLeaving && status === 'ready' ? 'true' : undefined}
          role={status === 'loading' ? 'status' : undefined}
          className="rs-loading"
          aria-busy={status === 'loading' ? 'true' : undefined}
          aria-hidden={status === 'ready' ? true : undefined}
        >
          <LoadingCardInner>
            <SkeletonHead className="rs-skel-head">
              {sectionHead ? (
                <>
                  <SkeletonEyebrow aria-hidden="true">{sectionHead.eyebrow}</SkeletonEyebrow>
                  <SkeletonHeading aria-hidden="true">{sectionHead.heading}</SkeletonHeading>
                  {sectionHead.subtitle && <SkeletonSubtitle aria-hidden="true">{sectionHead.subtitle}</SkeletonSubtitle>}
                  {cacheSlot === 'followup' && (
                    <SkeletonBar className="rs-skeleton" $width="240px" $height="15px" $radius="8px" />
                  )}
                </>
              ) : (
                <>
                  <SkeletonBar className="rs-skeleton rs-skel-eyebrow" $width="124px" $height="13px" $radius="999px" />
                  <SkeletonBar className="rs-skeleton rs-skel-title" $width="240px" $height="30px" />
                </>
              )}
            </SkeletonHead>
            {cacheSlot === 'board' ? (
              <>
                <SkeletonBar className="rs-skeleton" $width="100%" $height="76px" $radius="16px" />
                <SkeletonBar className="rs-skeleton" $width="100%" $height="58px" $radius="16px" />
                <SkeletonGrid className="rs-skel-grid" $columns={3}>
                  {[0, 1, 2].map((col) => (
                    <SkeletonLane key={col}>
                      <SkeletonBar className="rs-skeleton" $width="52%" $height="15px" />
                      <SkeletonCardBox>
                        <SkeletonBar className="rs-skeleton" $width="86%" $height="15px" />
                        <SkeletonBar className="rs-skeleton" $width="60%" $height="12px" />
                        <SkeletonBar className="rs-skeleton" $width="44%" $height="26px" $radius="8px" />
                      </SkeletonCardBox>
                      <SkeletonCardBox>
                        <SkeletonBar className="rs-skeleton" $width="78%" $height="15px" />
                        <SkeletonBar className="rs-skeleton" $width="54%" $height="12px" />
                      </SkeletonCardBox>
                    </SkeletonLane>
                  ))}
                </SkeletonGrid>
              </>
            ) : cacheSlot === 'followup' ? (
              <>
                <SkeletonCardBox>
                  <SkeletonBar className="rs-skeleton" $width="42%" $height="14px" />
                  <SkeletonBar className="rs-skeleton" $width="100%" $height="38px" $radius="10px" />
                </SkeletonCardBox>
                <SkeletonGrid className="rs-skel-grid" $columns={3}>
                  {[0, 1, 2].map((kpi) => (
                    <SkeletonCardBox key={kpi}>
                      <SkeletonBar className="rs-skeleton" $width="56px" $height="30px" />
                      <SkeletonBar className="rs-skeleton" $width="64%" $height="13px" />
                    </SkeletonCardBox>
                  ))}
                </SkeletonGrid>
                <SkeletonCardBox>
                  <SkeletonBar className="rs-skeleton" $width="210px" $height="18px" />
                  <SkeletonBar className="rs-skeleton" $width="58%" $height="13px" />
                </SkeletonCardBox>
              </>
            ) : cacheSlot === 'protocol' ? (
              <SkeletonGrid className="rs-skel-grid" $asymmetric>
                <SkeletonCardBox>
                  <SkeletonBar className="rs-skeleton" $width="46%" $height="20px" />
                  <SkeletonBar className="rs-skeleton" $width="78%" $height="14px" />
                  <SkeletonBar className="rs-skeleton" $width="100%" $height="58px" $radius="12px" />
                  <SkeletonBar className="rs-skeleton" $width="100%" $height="156px" $radius="12px" />
                  <SkeletonBar className="rs-skeleton" $width="60%" $height="40px" $radius="10px" />
                </SkeletonCardBox>
                <SkeletonStack>
                  <SkeletonCardBox>
                    <SkeletonBar className="rs-skeleton" $width="56%" $height="18px" />
                    <SkeletonBar className="rs-skeleton" $width="100%" $height="54px" $radius="12px" />
                  </SkeletonCardBox>
                  <SkeletonCardBox>
                    <SkeletonBar className="rs-skeleton" $width="52%" $height="18px" />
                    <SkeletonBar className="rs-skeleton" $width="88%" $height="14px" />
                    <SkeletonBar className="rs-skeleton" $width="82%" $height="14px" />
                    <SkeletonBar className="rs-skeleton" $width="74%" $height="14px" />
                  </SkeletonCardBox>
                </SkeletonStack>
              </SkeletonGrid>
            ) : (
              <SkeletonGrid className="rs-skel-grid">
                <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="120px" $radius="14px" />
                <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="120px" $radius="14px" />
              </SkeletonGrid>
            )}
            <LoadingLabel className="rs-muted rs-loading-label">Загружаем раздел «{title}»…</LoadingLabel>
          </LoadingCardInner>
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
      <RemoteOutlet
        ref={containerRef}
        className="rs-remote-outlet"
        data-pending={status !== 'ready' ? 'true' : undefined}
        data-from-loading={fromLoading ? 'true' : undefined}
        aria-hidden={status !== 'ready' ? true : undefined}
      />
    </RemoteWrap>
  )
}
