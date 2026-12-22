import { resolveRemoteUrl } from './remoteUrl'
import type { PaneActivity, RemoteModuleV1, RemoteWarmCache, RemoteWarmEntry, WarmTarget } from './types'
import { createVisibilityAwareServices } from './visibilityServices'
import { disposeWarmEntry, notifyEntry, syncEntryCallbacks, unmountQuietly } from './warmCache'

function buildMountContext(
  context: Record<string, unknown>,
  entry: RemoteWarmEntry,
  warmTarget?: WarmTarget,
): Record<string, unknown> {
  const { controller, activity } = entry
  const mountContext: Record<string, unknown> = { ...context, signal: controller.signal }
  if (warmTarget && 'services' in context) {
    mountContext.services = createVisibilityAwareServices(context.services, activity, controller.signal)
  }
  if (typeof context.navigate === 'function') {
    mountContext.navigate = (...args: unknown[]) =>
      !entry.attached || controller.signal.aborted ? undefined : entry.callbacks.navigate?.(...args)
  }
  if (typeof context.onUnauthorized === 'function') {
    mountContext.onUnauthorized = (...args: unknown[]) =>
      controller.signal.aborted ? undefined : entry.callbacks.onUnauthorized?.(...args)
  }
  if (typeof context.onChanged === 'function') {
    mountContext.onChanged = (...args: unknown[]) =>
      !entry.attached || controller.signal.aborted ? undefined : entry.callbacks.onChanged?.(...args)
  }
  return mountContext
}

export function startRemoteEntry({
  url, title, signature, context, retryToken, warmTarget, attached,
}: {
  url: string; title: string; signature: string
  context: Record<string, unknown>; retryToken: number; warmTarget?: WarmTarget; attached: boolean
}): RemoteWarmEntry {
  // A delayed remote must only ever own its own mount element.
  const outlet = document.createElement('div')
  const controller = new AbortController()
  const activity: PaneActivity = {
    active: true, dirtyAll: false, dirtyEntities: new Set(), subscribers: new Map(), readCache: new Map(),
  }
  const entry: RemoteWarmEntry = {
    signature, outlet, controller, ready: false, attached, listeners: new Set(), activity, callbacks: {},
  }
  syncEntryCallbacks(entry, context)
  if (warmTarget) warmTarget.cache.entries.set(warmTarget.slot, entry)

  const resolvedUrl = resolveRemoteUrl(url, retryToken)
  let deadline: number
  const clearDeadline = () => window.clearTimeout(deadline)
  const armDeadline = () => {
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
    armDeadline()
    const handle = await mod.mount(outlet, buildMountContext(context, entry, warmTarget))
    if (controller.signal.aborted) {
      await unmountQuietly(handle)
      return
    }
    entry.mounted = handle
    // Keep one loader visible until initial content or an error commits.
    const signal = controller.signal
    const observer = new MutationObserver(checkContent)
    armDeadline()
    function dispose() {
      observer.disconnect()
      clearDeadline()
      signal.removeEventListener('abort', dispose)
    }
    function checkContent() {
      if (outlet.hasChildNodes() && !outlet.querySelector('[role="status"][aria-busy="true"], .rb-skeleton-grid')) {
        dispose()
        if (signal.aborted) return
        entry.ready = true
        if (!entry.attached) entry.activity.active = false
        notifyEntry(entry)
      }
    }
    signal.addEventListener('abort', dispose, { once: true })
    observer.observe(outlet, { childList: true, subtree: true, attributeFilter: ['aria-busy', 'class', 'role'] })
    checkContent()
  }

  function fail(err: unknown) {
    if (controller.signal.aborted) return
    try {
      const key = window.System?.resolve?.(resolvedUrl) ?? resolvedUrl
      window.System?.delete?.(key)
    } catch { /* ignore cache eviction errors */ }
    entry.error = err instanceof Error ? err.message : `Не удалось загрузить раздел «${title}».`
    if (warmTarget && warmTarget.cache.entries.get(warmTarget.slot) === entry) {
      warmTarget.cache.entries.delete(warmTarget.slot)
    }
    notifyEntry(entry)
    disposeWarmEntry(entry)
  }

  void load().catch(fail)
  return entry
}

/** Prewarms a remote section into its warm cache entry while the outgoing view fades. */
export function prewarmRemoteSlot(
  warmCache: RemoteWarmCache,
  { cacheSlot, url, title, mountKey, context }: {
    cacheSlot: string; url: string; title: string; mountKey: string; context: Record<string, unknown>
  },
): void {
  const signature = `${url}\0${mountKey}`
  const existing = warmCache.entries.get(cacheSlot)
  if (existing && existing.signature === signature && !existing.error) {
    syncEntryCallbacks(existing, context)
    return
  }
  if (existing) warmCache.evict(cacheSlot)
  startRemoteEntry({ url, title, signature, context, retryToken: 0, warmTarget: { cache: warmCache, slot: cacheSlot }, attached: false })
}
