import { RemoteSlot as _RemoteSlot } from './features/remote/components/RemoteSlotView'
import { prewarmRemoteSlot as _prewarmRemoteSlot } from './features/remote/model/mountLifecycle'
import {
  prefetchRemoteModule as _prefetchRemoteModule,
  resolveRemoteUrl as _resolveRemoteUrl,
} from './features/remote/model/remoteUrl'
import type { RemoteWarmCache } from './features/remote/model/types'
import { createRemoteWarmCache as _createRemoteWarmCache } from './features/remote/model/warmCache'
import { SkeletonBar as _SkeletonBar } from './features/remote/styles/skeleton'
import { LoadingCard as _LoadingCard } from './features/remote/styles/slot'

export type { RemoteWarmCache }

export const createRemoteWarmCache = _createRemoteWarmCache
export const resolveRemoteUrl = _resolveRemoteUrl
export const prefetchRemoteModule = _prefetchRemoteModule
export const prewarmRemoteSlot = _prewarmRemoteSlot
export const LoadingCard = _LoadingCard
export const SkeletonBar = _SkeletonBar
export const RemoteSlot = _RemoteSlot
