export type MountedRemote = { unmount(): void | Promise<void> }

export type RemoteModuleV1 = {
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

export type RemoteServicesLike = Record<string, unknown> & {
  subscribe?: (entity: string, fn: () => void) => () => void
}

export type PaneActivity = {
  active: boolean
  dirtyAll: boolean
  dirtyEntities: Set<string>
  subscribers: Map<string, Set<() => void>>
  readCache: Map<string, unknown>
}

export type RemoteWarmEntry = {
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

export type WarmTarget = { cache: RemoteWarmCache; slot: string }

export type RemoteSlotProps = {
  url: string
  title: string
  context: Record<string, unknown>
  mountKey: string
  warmCache?: RemoteWarmCache
  cacheSlot?: string
}
