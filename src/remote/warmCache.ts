import type { MountedRemote, RemoteWarmCache, RemoteWarmEntry } from './types'

export async function unmountQuietly(handle: MountedRemote) {
  try {
    await handle.unmount()
  } catch {
    /* broken remote cannot block sibling disposal */
  }
}

export function disposeWarmEntry(entry: RemoteWarmEntry) {
  entry.attached = false
  entry.callbacks = {}
  entry.listeners.clear()
  entry.activity.active = false
  entry.activity.dirtyAll = false
  entry.activity.dirtyEntities.clear()
  entry.activity.subscribers.clear()
  entry.activity.readCache.clear()
  entry.controller.abort()
  const current = entry.mounted
  entry.mounted = undefined
  if (current) void unmountQuietly(current)
  entry.outlet.remove()
}

export function createRemoteWarmCache(): RemoteWarmCache {
  const entries = new Map<string, RemoteWarmEntry>()
  return {
    entries,
    evict(slot) {
      const existing = entries.get(slot)
      if (!existing) return
      entries.delete(slot)
      disposeWarmEntry(existing)
    },
    dispose() {
      const snapshot = Array.from(entries.values())
      entries.clear()
      snapshot.forEach(disposeWarmEntry)
    },
  }
}

export function syncEntryCallbacks(entry: RemoteWarmEntry, context: Record<string, unknown>) {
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

export function notifyEntry(entry: RemoteWarmEntry) {
  Array.from(entry.listeners).forEach(listener => listener())
}
