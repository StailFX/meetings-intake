import createCache, { type EmotionCache } from '@emotion/cache'
import { CacheProvider, ThemeProvider, keyframes } from '@emotion/react'
import { mfePalette, motion, tokens } from '@replica/ui'
import { useMemo, type ReactNode } from 'react'

export const replicaTheme = {
  pine: mfePalette.pine,
  pineHover: '#165247',
  pineDeep: mfePalette.pineDeep,
  pineDark: '#0d322b',
  lime: mfePalette.lime,
  bg: '#f6f7f1',
  paper: '#f4f6f0',
  surface: mfePalette.surface,
  surfaceSoft: mfePalette.surfaceSoft,
  ink: mfePalette.ink,
  muted: mfePalette.muted,
  line: '#d5dfd4',
  border: 'rgba(16, 63, 54, 0.11)',
  borderStrong: 'rgba(16, 63, 54, 0.22)',
  coral: mfePalette.coral,
  red: '#933d34',
  amber: mfePalette.amber,
  amberDark: '#795214',
  radii: {
    sm: '8px',
    md: tokens.radius.sm,
    nav: '11px',
    lg: '13px',
    xl: '16px',
    hero: tokens.radius.xl,
    pill: tokens.radius.pill,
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
  return theme &&
    typeof theme.pine === 'string' &&
    typeof theme.radii === 'object' &&
    theme.radii !== null &&
    typeof theme.shadows === 'object' &&
    theme.shadows !== null &&
    typeof theme.motion === 'object' &&
    theme.motion !== null
    ? (theme as ReplicaTheme)
    : replicaTheme
}

// Transforms on this ancestor would reposition fixed calendar and dialog overlays.
export const viewEnterKeyframes = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

export const toastInKeyframes = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
`

export const shimmerKeyframes = keyframes`
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
`

export const waveBreatheKeyframes = keyframes`
  0%, 100% { transform: scaleY(1); }
  50% { transform: scaleY(0.86); }
`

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
