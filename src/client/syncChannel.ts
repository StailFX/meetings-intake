import { SYNC_CHANNEL_NAME, isMatchingSyncScope } from '@replica/ui/runtime'
import { sandbox } from '../releaseRuntime'
import { normalizeApiBase } from './httpSignals'
import {
  getExplicitSyncScope,
  getSyncTeamScope,
  isTeamMode,
  setExplicitSyncScope,
} from './sessionState'
import type { SyncEntity } from './types'

const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(SYNC_CHANNEL_NAME)
;(channel as { unref?: () => void } | undefined)?.unref?.()
const listeners = new Map<SyncEntity, Set<() => void>>()

export function setSyncScope(scope: string | null) {
  setExplicitSyncScope(scope)
}

export function getSyncScope(): string {
  const explicit = getExplicitSyncScope()
  if (explicit !== null) return explicit
  const mode = sandbox ? 'sandbox' : 'live'
  const team = getSyncTeamScope() ?? (isTeamMode() ? 'team' : 'legacy')
  return `${mode}:${normalizeApiBase()}:${team}`
}

function emitLocal(entity: SyncEntity) {
  listeners.get(entity)?.forEach((fn) => fn())
}

channel?.addEventListener('message', (event: MessageEvent<{ entity?: SyncEntity; scope?: unknown }>) => {
  const data = event.data
  if (!data?.entity) return
  if (!isMatchingSyncScope(data.scope, getSyncScope())) return
  emitLocal(data.entity)
})

export function notifyEntity(entity: SyncEntity, scope = getSyncScope()) {
  emitLocal(entity)
  try {
    channel?.postMessage({ entity, scope })
  } catch {
    /* ignore BroadcastChannel errors after a succeeded mutation */
  }
}

export function subscribeEntity(entity: SyncEntity, fn: () => void) {
  let set = listeners.get(entity)
  if (!set) {
    set = new Set()
    listeners.set(entity, set)
  }
  set.add(fn)
  return () => {
    set?.delete(fn)
  }
}
