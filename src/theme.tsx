import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider, ThemeProvider, keyframes } from '@emotion/react'
import { motion } from '@replica/ui'
import { useMemo, type ReactNode } from 'react'

export const replicaTheme = {
  pine: '#103f36',
  pineHover: '#165247',
  pineDeep: '#0a2b25',
  pineDark: '#0d322b',
  lime: '#d8f6a2',
  bg: '#f6f7f1',
  paper: '#f4f6f0',
  surface: '#ffffff',
  surfaceSoft: '#fafbf8',
  ink: '#172e29',
  muted: '#526961',
  line: '#d5dfd4',
  border: 'rgba(16, 63, 54, 0.11)',
  borderStrong: 'rgba(16, 63, 54, 0.22)',
  coral: '#c94a3d',
  red: '#933d34',
  amber: '#c8841d',
  amberDark: '#795214',
  radii: {
    sm: '8px',
    md: '10px',
    nav: '11px',
    lg: '13px',
    xl: '16px',
    hero: '18px',
    pill: '999px',
  },
  shadows: {
    card: '0 1px 2px rgba(16, 63, 54, 0.04), 0 8px 24px -14px rgba(16, 63, 54, 0.12)',
    cardHover: '0 4px 12px -4px rgba(16, 63, 54, 0.08), 0 16px 32px -18px rgba(16, 63, 54, 0.18)',
    hero: '0 12px 30px -16px rgba(13, 50, 43, 0.45)',
    toast: '0 12px 32px -8px rgba(16, 63, 54, 0.35)',
    focusRing: '0 0 0 3.5px rgba(16, 63, 54, 0.12)',
  },
  motion: {
    ease: 'cubic-bezier(0.22, 1, 0.36, 1)',
    fast: motion.hover,
    base: '180ms',
    enter: motion.route,
    switchEase: 'cubic-bezier(0.3, 0, 0.2, 1)',
  },
} as const

export type ReplicaTheme = typeof replicaTheme

declare module '@emotion/react' {
  export interface Theme extends ReplicaTheme {}
}

export function resolveTheme(theme?: Partial<ReplicaTheme> | null): ReplicaTheme {
  return theme && typeof theme.pine === 'string' ? (theme as ReplicaTheme) : replicaTheme
}

export const SELECT_CHEVRON_PINE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23103f36' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")"

export const SELECT_CHEVRON_LIME =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23d8f6a2' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")"

// Transforms on this ancestor would reposition fixed calendar and dialog overlays.
export const viewEnterKeyframes = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`

export const toastInKeyframes = keyframes`
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`

export const shimmerKeyframes = keyframes`
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
`

export const pulseKeyframes = keyframes`
  0%, 100% {
    opacity: 1;
    box-shadow: 0 0 0 3px rgba(185, 236, 110, 0.22);
  }
  50% {
    opacity: 0.72;
    box-shadow: 0 0 0 6px rgba(185, 236, 110, 0.08);
  }
`

export const waveBreatheKeyframes = keyframes`
  0%, 100% {
    transform: scaleY(1);
  }
  50% {
    transform: scaleY(0.86);
  }
`

let sharedClientCache: EmotionCache | undefined

export function createIntakeEmotionCache(): EmotionCache {
  return createCache({ key: 'ri' })
}

function getDefaultEmotionCache(): EmotionCache {
  if (typeof document === 'undefined') {
    return createIntakeEmotionCache()
  }
  if (!sharedClientCache) {
    sharedClientCache = createIntakeEmotionCache()
  }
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
