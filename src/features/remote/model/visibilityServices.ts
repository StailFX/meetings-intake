import type { PaneActivity, RemoteServicesLike } from './types'

const MAX_READ_CACHE_ENTRIES = 30
const CACHED_READ_METHODS = new Set([
  'listMeetings',
  'listTasks',
  'getTask',
  'listQuestions',
  'listAgendas',
  'listSourceMeetings',
  'getSource',
])

function writeBoundedReadCache(cache: Map<string, unknown>, key: string, value: unknown) {
  if (cache.has(key)) cache.delete(key)
  else if (cache.size >= MAX_READ_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest !== undefined) cache.delete(oldest)
  }
  cache.set(key, value)
}

export function createVisibilityAwareServices(raw: unknown, activity: PaneActivity, signal: AbortSignal): unknown {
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
      const listener = () => (activity.active ? fn() : activity.dirtyEntities.add(entity))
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
      const keyArgs = args.filter(arg => !(typeof AbortSignal !== 'undefined' && arg instanceof AbortSignal))
      try { cacheKey = `${name}:${JSON.stringify(keyArgs)}` } catch { cacheKey = name }
      if (!activity.active && activity.readCache.has(cacheKey)) {
        const cached = activity.readCache.get(cacheKey)
        writeBoundedReadCache(activity.readCache, cacheKey, cached)
        activity.dirtyAll = true
        return Promise.resolve(cached)
      }
      const result = bound(...args)
      if (result && typeof (result as Promise<unknown>).then === 'function') {
        return (result as Promise<unknown>).then(value => {
          if (!signal.aborted) writeBoundedReadCache(activity.readCache, cacheKey, value)
          return value
        })
      }
      return result
    }
  }
  return wrapped
}

export function flushDirtySubscribers(activity: PaneActivity) {
  if (!activity.dirtyAll && activity.dirtyEntities.size === 0) return
  const callbacks = new Set<() => void>()
  if (activity.dirtyAll) activity.subscribers.forEach(set => set.forEach(fn => callbacks.add(fn)))
  else activity.dirtyEntities.forEach(entity => activity.subscribers.get(entity)?.forEach(fn => callbacks.add(fn)))
  activity.dirtyAll = false
  activity.dirtyEntities.clear()
  if (!callbacks.size) return
  queueMicrotask(() => {
    if (!activity.active) {
      activity.dirtyAll = true
      return
    }
    callbacks.forEach(fn => fn())
  })
}
