import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider, ThemeProvider } from '@emotion/react'
import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { guestColors as _guestColors } from './runtime/guestColors'
import {
  replicaTheme as _replicaTheme,
  resolveTheme as _resolveTheme,
  shimmerKeyframes as _shimmerKeyframes,
  toastInKeyframes as _toastInKeyframes,
  viewEnterKeyframes as _viewEnterKeyframes,
  waveBreatheKeyframes as _waveBreatheKeyframes,
  type ReplicaTheme,
} from './runtime/themeTokens'
import { workspaceColors as _workspaceColors } from './runtime/workspaceColors'

export type { ReplicaTheme }
export const guestColors = _guestColors
export const workspaceColors = _workspaceColors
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

const IntakeProviderContext = createContext(false)

export function IntakeEmotionProvider({
  children,
  cache,
}: {
  children: ReactNode
  cache?: EmotionCache
}) {
  const hasParentProvider = useContext(IntakeProviderContext)
  const emotionCache = useMemo(
    () => (hasParentProvider && !cache ? null : (cache ?? getDefaultEmotionCache())),
    [cache, hasParentProvider],
  )
  if (!emotionCache) return <>{children}</>
  return (
    <IntakeProviderContext.Provider value={true}>
      <CacheProvider value={emotionCache}>
        <ThemeProvider theme={replicaTheme}>{children}</ThemeProvider>
      </CacheProvider>
    </IntakeProviderContext.Provider>
  )
}
