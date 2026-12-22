import { ReplicaMark } from '@replica/ui'
import type { HTMLAttributes } from 'react'
import { readSessionToken } from '../apiClient'
import { sandbox } from '../releaseRuntime'
import { shellRoute } from '../shellRouting'
import {
  ProgressBackdrop,
  ProgressBar,
  ProgressBrand,
  ProgressCaption,
  ProgressCard,
  ProgressTrack,
} from './guest.styles'

export type LoadingTone = 'dark' | 'light'

export function resolveLoadingTone(): LoadingTone {
  if (sandbox) return 'light'
  try {
    if (readSessionToken()) return 'light'
  } catch {
    /* ignore storage errors */
  }
  try {
    const raw = typeof window !== 'undefined' ? shellRoute() : '/'
    const path = raw.split('?')[0].replace(/\/+$/, '') || '/'
    if (
      path === '/' ||
      path === '/login' ||
      path === '/register' ||
      /^\/invite\/[^/]+$/.test(path) ||
      /^\/reset-password\/[^/]+$/.test(path)
    ) {
      return 'dark'
    }
  } catch {
    return 'dark'
  }
  return 'light'
}

export function SessionProgress({
  tone,
  caption,
  overlay = false,
  leaving = false,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  tone?: LoadingTone
  caption?: string
  overlay?: boolean
  leaving?: boolean
}) {
  const resolvedTone = tone ?? resolveLoadingTone()
  const isDark = resolvedTone === 'dark'
  const label = caption ?? (isDark ? 'Открываем Реплику…' : 'Загружаем рабочее пространство…')
  return (
    <ProgressBackdrop
      data-tone={resolvedTone}
      data-leaving={leaving ? '' : undefined}
      $dark={isDark}
      $overlay={overlay}
      $leaving={leaving}
      {...rest}
    >
      <ProgressCard className="rs-session-progress-card" $leaving={leaving}>
        <ProgressBrand $dark={isDark}>
          <ReplicaMark size={44} inverted={isDark} />
          <span>Реплика</span>
        </ProgressBrand>
        <ProgressTrack aria-hidden="true" $dark={isDark}>
          <ProgressBar className="rs-session-progress-indicator" $dark={isDark} />
        </ProgressTrack>
        <ProgressCaption $dark={isDark}>{label}</ProgressCaption>
      </ProgressCard>
    </ProgressBackdrop>
  )
}
