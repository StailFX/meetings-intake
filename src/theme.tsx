import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider, ThemeProvider } from '@emotion/react'
import { useMemo, type ReactNode } from 'react'
import {
  replicaTheme as _replicaTheme,
  resolveTheme as _resolveTheme,
  shimmerKeyframes as _shimmerKeyframes,
  toastInKeyframes as _toastInKeyframes,
  viewEnterKeyframes as _viewEnterKeyframes,
  waveBreatheKeyframes as _waveBreatheKeyframes,
  type ReplicaTheme,
} from './runtime/themeTokens'

export type { ReplicaTheme }
export const replicaTheme = _replicaTheme
export const resolveTheme = _resolveTheme
export const shimmerKeyframes = _shimmerKeyframes
export const toastInKeyframes = _toastInKeyframes
export const viewEnterKeyframes = _viewEnterKeyframes
export const waveBreatheKeyframes = _waveBreatheKeyframes

declare module '@emotion/react' {
  export interface Theme extends ReplicaTheme {}
}

let sharedClientCache: EmotionCache | undefined

export function createIntakeEmotionCache(): EmotionCache {
  return createCache({ key: 'ri' })
}

function getDefaultEmotionCache(): EmotionCache {
  if (typeof document === 'undefined') return createIntakeEmotionCache()
  sharedClientCache ??= createIntakeEmotionCache()
  return sharedClientCache
}

export function IntakeEmotionProvider({
  children,
  cache,
}: {
  children: ReactNode
  cache?: EmotionCache
}) {
  const emotionCache = useMemo(() => cache ?? getDefaultEmotionCache(), [cache])
  return (
    <CacheProvider value={emotionCache}>
      <ThemeProvider theme={replicaTheme}>{children}</ThemeProvider>
    </CacheProvider>
  )
}
