import { PasswordRules, passwordError } from './PasswordRules'
import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { Button, ButtonBase, PasswordField, ReplicaMark, TextField, tokens } from '@replica/ui'
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type HTMLAttributes } from 'react'
import { expireTeamSession, getIdentity, readSessionToken, signIn, subscribeUnauthorized, type Identity } from './apiClient'
import { sandbox } from './releaseRuntime'
import { shellRoute } from './shellRouting'
import { replicaTheme as theme } from './theme'

export const Panel = styled.section`
  box-sizing: border-box;
  background: white;
  color: ${theme.ink};
  font: 15px/1.5 Inter, system-ui, sans-serif;
  padding: 24px;
  border-radius: 16px;
  border: 1px solid ${theme.border};
  box-shadow: ${theme.shadows.card};
  overflow-wrap: anywhere;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  form, article { display: grid; gap: 16px; min-width: 0; align-items: center; }
  article {
    border-top: 1px solid ${theme.border};
    padding-top: 20px;
    grid-template-columns: minmax(0, 1fr) 188px 104px;
  }
  article > div:first-of-type { display: grid; gap: 2px; min-width: 0; }
  article > div:first-of-type span { font-size: 13px; color: ${theme.muted}; }
  article > p { color: ${theme.muted}; font-size: 14px; grid-column: 2 / -1; }
  article > button {
    color: ${theme.red};
    background: transparent;
    border-color: #e9cbc8;
    box-shadow: none;
  }
  article > button:hover:not(:disabled) { background: #fff3f1; color: #832e26; border-color: #d6968a; }
  h1, h2, p { margin: 0; }
  h2 { font-size: 20px; letter-spacing: -0.03em; line-height: 1.25; }
  [role=alert] { color: #a52922; }
  @media (max-width: 680px) {
    padding: 16px;
    gap: 16px;
    && input { font-size: 16px; }
    article { grid-template-columns: minmax(0, 1fr) auto; gap: 12px; padding-top: 16px; }
    article > div:first-of-type, article > p { grid-column: 1 / -1; }
    article > button { padding-inline: 12px; }
  }
`

const accessEnter = keyframes`
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`
const accessSwap = keyframes`
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`
const progressSlide = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(100px); }
`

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
    if (path === '/' || path === '/login' || path === '/register' || /^\/invite\/[^/]+$/.test(path) || /^\/reset-password\/[^/]+$/.test(path)) {
      return 'dark'
    }
  } catch {
    return 'dark'
  }
  return 'light'
}

const ProgressBackdrop = styled.div<{ $dark: boolean; $overlay?: boolean; $leaving?: boolean }>`
  position: ${({ $overlay }) => ($overlay ? 'fixed' : 'relative')};
  inset: ${({ $overlay }) => ($overlay ? '0' : 'auto')};
  z-index: ${({ $overlay }) => ($overlay ? '9999' : 'auto')};
  min-height: 100vh;
  min-height: 100svh;
  display: grid;
  place-items: center;
  padding: 24px;
  box-sizing: border-box;
  font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  background: ${({ $dark }) =>
    $dark
      ? 'radial-gradient(ellipse at 86% 28%, #1d5a48 0%, transparent 48%), radial-gradient(ellipse at 12% 105%, #185044 0%, transparent 47%), linear-gradient(118deg, #082b25 20%, #092e27 68%, #08231f)'
      : '#f4f6f0'};
  color: ${({ $dark }) => ($dark ? '#ffffff' : '#172e29')};
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
  transition: opacity 520ms cubic-bezier(0.22, 0.61, 0.26, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

const ProgressCard = styled.div<{ $leaving?: boolean }>`
  display: grid;
  justify-items: center;
  gap: 18px;
  text-align: center;
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  transform: ${({ $leaving }) => ($leaving ? 'scale(0.97)' : 'none')};
  transition: opacity 360ms ease-out, transform 420ms cubic-bezier(0.22, 0.61, 0.26, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    transform: none;
  }
`

const ProgressBrand = styled.div<{ $dark: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 24px;
  font-weight: 720;
  line-height: 1.1;
  letter-spacing: -0.045em;

  svg {
    box-shadow: ${({ $dark }) =>
      $dark
        ? '0 8px 24px -8px rgba(216, 246, 162, 0.4)'
        : '0 8px 24px -8px rgba(16, 63, 54, 0.28)'};
  }
`

const ProgressTrack = styled.div<{ $dark: boolean }>`
  width: 148px;
  height: 3px;
  border-radius: 999px;
  overflow: hidden;
  background: ${({ $dark }) => ($dark ? 'rgba(216, 246, 162, 0.18)' : 'rgba(16, 63, 54, 0.12)')};
`

const ProgressBar = styled.div<{ $dark: boolean }>`
  width: 48px;
  height: 100%;
  border-radius: 999px;
  background: ${({ $dark }) => ($dark ? '#d8f6a2' : '#103f36')};
  animation: ${progressSlide} 1.1s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transform: none;
    width: 100%;
    opacity: 0.72;
  }
`

const ProgressCaption = styled.p<{ $dark: boolean }>`
  margin: 0;
  font-size: 13.5px;
  line-height: 1.4;
  font-weight: 500;
  color: ${({ $dark }) => ($dark ? 'rgba(211, 226, 220, 0.82)' : '#526961')};
`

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

const Center = styled.main`
  position: relative;
  isolation: isolate;
  overflow-x: clip;
  min-height: 100vh;
  min-height: 100svh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(ellipse at 86% 24%, #1d5a48 0%, transparent 48%),
    radial-gradient(ellipse at 12% 102%, #175243 0%, transparent 46%),
    linear-gradient(122deg, #072721 15%, #0a3029 66%, #07211c);
  color: #ffffff;
  font-family: ${tokens.font.sans};
  -webkit-font-smoothing: antialiased;

  &, & *, & *::before, & *::after { box-sizing: border-box; }

  .access-soundscape {
    position: absolute;
    inset: auto 0 0;
    width: 100%;
    height: min(44vh, 420px);
    pointer-events: none;
    z-index: 0;
    opacity: 0.46;
  }

  .access-topbar {
    position: relative;
    z-index: 2;
    width: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding: 20px clamp(16px, 4vw, 48px) 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .access-top-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 21px;
    font-weight: 720;
    letter-spacing: -0.045em;
    color: #ffffff;
  }

  .access-home {
    margin-left: auto;
    border: 1px solid rgba(237, 255, 246, 0.26);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    color: #edf8f2;
    font-size: 14px;
    font-weight: 560;
    min-height: 40px;
    padding: 0 18px;
    gap: 8px;
  }

  .access-home:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(216, 246, 162, 0.46);
    color: #ffffff;
  }

  .access-home:focus-visible {
    outline: 2px solid #d8f6a2;
    outline-offset: 3px;
  }

  .access-stage {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 1180px;
    margin: auto;
    padding: clamp(20px, 4vh, 44px) clamp(16px, 4vw, 48px) clamp(28px, 5vh, 52px);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-items: center;
    gap: 32px;
  }

  @media (min-width: 960px) {
    .access-stage {
      grid-template-columns: minmax(0, 1.06fr) minmax(0, 448px);
      justify-items: stretch;
      gap: clamp(44px, 6vw, 108px);
    }
  }

  .access-story {
    display: none;
    @media (min-width: 960px) {
      display: grid;
      align-content: center;
      gap: 0;
      min-width: 0;
    }
  }

  .access-kicker {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: #d8f6a2;
    font-size: 12px;
    font-weight: 660;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    margin-bottom: 20px;
  }

  .access-headline {
    margin: 0;
    font: 700 clamp(44px, 4.4vw, 64px)/1.06 ${tokens.font.sans};
    letter-spacing: -0.052em;
    color: #ffffff;
    em {
      display: block;
      font: italic 1.1em/1.12 ${tokens.font.serif};
      letter-spacing: -0.04em;
      color: #d8f6a2;
    }
  }

  .access-lead {
    margin: 22px 0 0;
    max-width: 38ch;
    font-size: 16.5px;
    line-height: 1.56;
    color: rgba(214, 232, 224, 0.86);
    text-wrap: pretty;
  }

  .access-steps {
    list-style: none;
    margin: 34px 0 0;
    padding: 2px 0 2px 20px;
    border-left: 1px solid rgba(216, 246, 162, 0.24);
    display: grid;
    gap: 16px;
    max-width: 430px;
  }

  .access-steps li {
    display: grid;
    grid-template-columns: 26px minmax(0, 1fr);
    gap: 12px;
    align-items: baseline;
  }

  .access-step-num {
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.06em;
    font-variant-numeric: tabular-nums;
    color: #d8f6a2;
  }

  .access-step-copy {
    display: grid;
    gap: 2px;
    font-size: 13.5px;
    line-height: 1.45;
    color: rgba(203, 224, 215, 0.78);
    strong {
      font-size: 14.5px;
      font-weight: 640;
      letter-spacing: -0.015em;
      color: #f3fbf7;
    }
  }

  .access-card {
    width: min(100%, 448px);
    min-width: 0;
    justify-self: center;
    background: #fdfefb;
    padding: clamp(24px, 4vw, 36px);
    border-radius: 24px;
    border: 1px solid rgba(216, 246, 162, 0.18);
    box-shadow:
      0 32px 72px -20px rgba(3, 18, 15, 0.58),
      0 12px 28px -12px rgba(3, 18, 15, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.92);
    gap: 20px;
  }

  .access-card-head {
    display: grid;
    gap: 8px;
  }

  .access-head-swap {
    display: grid;
    gap: 8px;
  }

  .access-extra-fields {
    display: grid;
    gap: 14px;
    min-width: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .access-head-swap[data-swapped='true'],
    .access-extra-fields[data-swapped='true'],
    .access-footer[data-swapped='true'] {
      animation: ${accessSwap} 340ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
    }
  }

  .access-card-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;
    font-weight: 720;
    letter-spacing: -0.04em;
    color: ${theme.ink};
    margin-bottom: 4px;
  }

  .access-card h1 {
    font-size: clamp(24px, 2.5vw, 28px);
    font-weight: 720;
    letter-spacing: -0.04em;
    line-height: 1.15;
    color: ${theme.ink};
  }

  .access-card h1:focus-visible {
    outline: 2px solid ${theme.pine};
    outline-offset: 4px;
    border-radius: 6px;
  }

  .access-subtitle {
    font-size: 14px;
    line-height: 1.5;
    color: ${theme.muted};
  }

  .access-card form {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .access-alert {
    padding: 10px 14px;
    border-radius: 12px;
    background: #fff3f1;
    border: 1px solid #f0c9c3;
    color: #a52922;
    font-size: 13.5px;
    line-height: 1.45;
    font-weight: 520;
  }

  .access-submit {
    margin-top: 6px;
    min-height: 46px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 640;
    letter-spacing: -0.01em;
    box-shadow: 0 10px 22px -12px rgba(16, 63, 54, 0.55);
  }

  .access-help-note {
    margin: -4px 0 0;
    font-size: 12.5px;
    line-height: 1.45;
    color: ${theme.muted};
  }

  .access-footer {
    border-top: 1px solid rgba(16, 63, 54, 0.1);
    padding-top: 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 4px 8px;
    font-size: 13.5px;
    color: ${theme.muted};
  }

  .access-switch-btn {
    color: ${theme.pine};
    font-size: 13.5px;
    font-weight: 660;
    min-height: 36px;
    padding: 4px 6px;
    border-radius: 8px;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.34);
    transition: color 150ms ease, text-decoration-color 150ms ease, background-color 150ms ease;
  }

  .access-switch-btn:hover:not(:disabled) {
    color: ${theme.pineHover};
    text-decoration-color: ${theme.pineHover};
    background: rgba(16, 63, 54, 0.05);
  }

  .access-switch-btn:focus-visible {
    outline: 2px solid ${theme.pine};
    outline-offset: 2px;
  }

  @media (min-width: 960px) {
    .access-card-brand {
      display: none;
    }
  }

  @media (max-width: 959px) {
    .access-top-brand {
      display: none;
    }
    .access-topbar {
      padding: 14px 16px 0;
    }
    .access-topbar:not(:has(.access-home)) {
      display: none;
    }
    .access-stage {
      margin: 0 auto;
      padding: clamp(16px, 4vh, 36px) 16px 32px;
    }
  }

  @media (max-width: 600px), (max-height: 520px) {
    .access-topbar {
      padding: 10px 14px 0;
    }
    .access-stage {
      padding: 12px 14px 20px;
    }
    .access-card {
      padding: 20px;
      border-radius: 20px;
      gap: 14px;
    }
    .access-card-brand {
      margin-bottom: 0;
    }
    .access-card h1 {
      font-size: clamp(22px, 6.5vw, 26px);
    }
    && input { font-size: 16px; min-height: 46px; }
    && .access-submit { min-height: 44px; }
    .access-switch-btn { min-height: 44px; }
  }

  @media (max-height: 420px) {
    .access-topbar {
      padding-top: 6px;
    }
    .access-stage {
      padding-top: 6px;
      padding-bottom: 12px;
    }
    .access-card {
      padding: 14px 16px;
      gap: 10px;
    }
    .access-card-brand,
    .access-subtitle {
      display: none;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .access-topbar {
      animation: ${accessEnter} 460ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
    }
    .access-story {
      animation: ${accessEnter} 540ms cubic-bezier(0.22, 0.61, 0.26, 1) 40ms backwards;
    }
    .access-card {
      animation: ${accessEnter} 560ms cubic-bezier(0.22, 0.61, 0.26, 1) 90ms backwards;
    }
  }
`

function AccessSoundscape() {
  const id = useId()
  return (
    <svg className="access-soundscape" aria-hidden="true" viewBox="0 0 1440 420" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#80dbb9" stopOpacity=".35" />
          <stop offset=".28" stopColor="#d8f6a2" stopOpacity=".72" />
          <stop offset=".62" stopColor="#62dbba" stopOpacity=".18" />
          <stop offset="1" stopColor="#a5ef9e" stopOpacity=".52" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id})`} strokeWidth=".85">
        {Array.from({ length: 36 }, (_, n) => {
          const t = n / 35
          return (
            <path
              key={n}
              opacity={0.78 - t * 0.6}
              d={`M-20 ${170 + t * 230} C220 ${470 - t * 330} 410 ${170 + t * 240} 620 ${250 + t * 52} S960 ${460 - t * 390} 1180 ${210 + t * 120} S1390 ${40 + t * 240} 1480 ${86 + t * 210}`}
            />
          )
        })}
      </g>
    </svg>
  )
}

function AccessBackArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10.5 3.5 6 8l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function AccessWaveGlyph() {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" fill="none" aria-hidden="true">
      <path
        d="M2 8h2.2l1.6-4.5L8.2 13l2.6-10 2.3 7.8L15 6.5 16.4 8H18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function message(error: unknown) {
  if (error instanceof Error && 'status' in error && Number(error.status) < 500) return error.message
  return 'Не удалось выполнить запрос. Проверьте соединение и повторите попытку.'
}

export type Session = 'loading' | 'error' | 'login' | 'legacy' | Identity

export type SessionControl = {
  session: Session
  account: Identity | null
  setSession: (next: Session) => void
  retry: () => void
}

export function useSession(enabled: boolean, apiBaseUrl: string): SessionControl {
  const [session, setSession] = useState<Session>(sandbox || typeof document === 'undefined' ? 'legacy' : 'loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (sandbox) return
    let active = true
    setSession('loading')
    getIdentity(enabled, apiBaseUrl).then(account => {
      if (active) setSession(account ?? 'legacy')
    }).catch(error => {
      if (!active) return
      if (error.status === 401) {
        expireTeamSession()
        setSession('login')
      } else setSession('error')
    })
    return () => { active = false }
  }, [enabled, apiBaseUrl, attempt])

  const account = typeof session === 'object' ? session : null
  useEffect(() => {
    if (!account) return
    function expire() {
      expireTeamSession()
      setSession('login')
    }
    const unsubscribe = subscribeUnauthorized(expire)
    window.addEventListener('replica:unauthorized', expire)
    return () => {
      unsubscribe()
      window.removeEventListener('replica:unauthorized', expire)
    }
  }, [account])
  return { session, account, setSession, retry: () => setAttempt(n => n + 1) }
}

export function Access({ session, retry, invite, resetToken, onSuccess, initialRegister = false, guestEmail, navigateGuest, loadingTone }: {
  session: Session; retry: () => void; invite?: string; resetToken?: string; onSuccess: (account: Identity) => void
  guestEmail?: { current: string }
  initialRegister?: boolean; navigateGuest?: (route: '/' | '/login' | '/register') => void
  loadingTone?: LoadingTone
}) {
  const [fields, setFields] = useState<Record<string, string>>({})
  const [register, setRegister] = useState(Boolean(initialRegister) && !invite && !resetToken)
  const [password, setPassword] = useState('')
  useEffect(() => { setPassword('') }, [register, invite, resetToken])
  const [swapped, setSwapped] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const cardRef = useRef<HTMLElement>(null)
  const settledHeightRef = useRef<number | null>(null)
  const morphingRef = useRef(false)
  const previousForm = useRef(register)
  const syncedInitialRef = useRef(Boolean(initialRegister) && !invite && !resetToken)

  useEffect(() => {
    const next = Boolean(initialRegister) && !invite && !resetToken
    if (syncedInitialRef.current === next) return
    syncedInitialRef.current = next
    setRegister(next)
    setError('')
    setFields({})
    setSwapped(true)
  }, [initialRegister, invite, resetToken])

  useEffect(() => {
    const card = cardRef.current
    if (!card || typeof ResizeObserver === 'undefined') return
    const updateHeight = () => {
      if (!morphingRef.current) {
        settledHeightRef.current = card.offsetHeight
      }
    }
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(card)
    return () => observer.disconnect()
  }, [session])

  useLayoutEffect(() => {
    if (previousForm.current === register) return
    previousForm.current = register
    heading.current?.focus({ preventScroll: true })
    heading.current?.closest('main')?.scrollIntoView({ block: 'start', behavior: 'instant' })

    const card = cardRef.current
    const from = settledHeightRef.current
    const reduced = typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!card || from === null || reduced || window.innerHeight < 460 || typeof card.animate !== 'function') return
    const to = card.offsetHeight
    if (Math.abs(to - from) < 2) return

    morphingRef.current = true
    card.style.overflow = 'hidden'
    const anim = card.animate(
      [{ height: `${from}px` }, { height: `${to}px` }],
      { duration: 380, easing: 'cubic-bezier(0.22, 0.61, 0.26, 1)' },
    )
    const cleanup = () => {
      morphingRef.current = false
      card.style.overflow = ''
      settledHeightRef.current = card.offsetHeight
    }
    anim.onfinish = cleanup
    anim.oncancel = cleanup
    return () => {
      anim.cancel()
    }
  }, [register])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = resetToken ? 'Новый пароль' : invite ? 'Принять приглашение' : register ? 'Регистрация команды' : 'Вход'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body: Record<string, string> = {}
    new FormData(event.currentTarget).forEach((value, key) => { body[key] = String(value) })
    body.email = body.email.trim()
    const issues: Record<string, string> = {}
    if (register && !body.teamName.trim()) issues.teamName = 'Введите название команды.'
    if (register && !body.name.trim()) issues.name = 'Введите имя.'
    if (!body.email) issues.email = 'Введите email.'
    else if (!emailPattern.test(body.email)) issues.email = 'Проверьте адрес электронной почты.'
    if (!body.password) issues.password = 'Введите пароль.'
    else if (register || resetToken) {
      const issue = passwordError(body.password)
      if (issue) issues.password = issue
    }
    setFields(issues)
    setError('')
    const first = Object.keys(issues)[0]
    if (first) {
      if (!register && !resetToken && !body.email && !body.password) setError('Введите email и пароль.')
      event.currentTarget.querySelector<HTMLInputElement>(`input[name="${first}"]`)?.focus()
      return
    }
    if (!body.name?.trim()) delete body.name
    setBusy(true)
    setError('')
    try {
      const endpoint = resetToken
        ? `/auth/reset-password/${encodeURIComponent(resetToken)}` as const
        : invite
          ? `/invites/${encodeURIComponent(invite)}/accept` as const
          : register
            ? '/auth/register' as const
            : '/auth/login' as const
      onSuccess(await signIn(endpoint, body))
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  if (session === 'loading') {
    return <SessionProgress tone={loadingTone} role="status" aria-busy="true" aria-label="Проверяем вход" />
  }
  return (
    <Center lang="ru">
      <AccessSoundscape />
      <header className="access-topbar">
        <span className="access-top-brand">
          <ReplicaMark inverted size={32} />
          Реплика
        </span>
        {navigateGuest && (
          <Button
            variant="ghost"
            className="access-home"
            disabled={busy}
            iconLeft={<AccessBackArrow />}
            onClick={() => navigateGuest('/')}
          >
            На главную
          </Button>
        )}
      </header>
      <div className="access-stage">
        <div className="access-story" aria-hidden="true">
          <div className="access-kicker">
            <AccessWaveGlyph />
            Поручения из встреч
          </div>
          <p className="access-headline">
            От слов<em>к поручениям</em>
          </p>
          <p className="access-lead">
            Превращайте записи и расшифровки встреч в проверенные задачи с привязкой к цитатам и срокам.
          </p>
          <ol className="access-steps">
            <li>
              <span className="access-step-num">01</span>
              <span className="access-step-copy">
                <strong>Протокол с цитатами</strong>
                <span>Каждое поручение и решение связано с репликой</span>
              </span>
            </li>
            <li>
              <span className="access-step-num">02</span>
              <span className="access-step-copy">
                <strong>Командная доска</strong>
                <span>Исполнители, сроки и статусы без ручного переноса</span>
              </span>
            </li>
            <li>
              <span className="access-step-num">03</span>
              <span className="access-step-copy">
                <strong>Повестка и сводка</strong>
                <span>Контекст готов к следующей встрече команды</span>
              </span>
            </li>
          </ol>
        </div>
        <Panel ref={cardRef} className="access-card">
          <div className="access-card-head">
            <div className="access-card-brand">
              <ReplicaMark size={30} />
              <span>Реплика</span>
            </div>
            {session !== 'error' && (
              <div
                key={resetToken ? 'reset' : invite ? 'invite' : register ? 'register' : 'login'}
                className="access-head-swap"
                data-swapped={swapped ? 'true' : undefined}
              >
                <h1 ref={heading} tabIndex={-1}>{title}</h1>
                <p className="access-subtitle">
                  {resetToken
                    ? 'Введите email вашего аккаунта и задайте новый пароль не короче 10 символов.'
                    : invite
                      ? 'Если у вас уже есть аккаунт, введите свой email и пароль. Для нового аккаунта укажите также имя.'
                      : register
                        ? 'Создайте пространство для встреч и поручений. Пригласить коллег можно позже.'
                        : 'Войдите в рабочее пространство вашей команды.'}
                </p>
              </div>
            )}
          </div>
          {session === 'error' ? (
            <>
              <p className="access-alert" role="alert">Не удалось проверить сессию.</p>
              <Button className="access-submit" onClick={retry}>Повторить</Button>
            </>
          ) : (
            <>
              <form
                noValidate
                onSubmit={submit}
                onInput={event => {
                  const input = event.target
                  if (!(input instanceof HTMLInputElement)) return
                  if (input.name === 'email' && guestEmail) guestEmail.current = input.value
                  if (fields[input.name]) setFields(current => ({ ...current, [input.name]: '' }))
                  setError('')
                }}
              >
                {(register || invite) && !resetToken && (
                  <div className="access-extra-fields" data-swapped={swapped ? 'true' : undefined}>
                    {register && (
                      <TextField
                        name="teamName"
                        error={fields.teamName}
                        label="Название команды"
                        placeholder="Например, Команда продукта"
                        required
                        maxLength={150}
                        autoComplete="organization"
                      />
                    )}
                    <TextField
                      name="name"
                      error={fields.name}
                      label="Имя"
                      placeholder="Как к вам обращаться"
                      required={register}
                      maxLength={150}
                      autoComplete="name"
                    />
                  </div>
                )}
                <TextField
                  name="email"
                  error={fields.email}
                  defaultValue={guestEmail?.current}
                  label="Email"
                  placeholder="name@company.ru"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="username"
                />
                <PasswordField
                  key={resetToken ? 'reset' : invite ? 'invite' : register ? 'register' : 'login'}
                  name="password"
                  error={fields.password}
                  label={resetToken ? 'Новый пароль' : 'Пароль'}
                  required
                  maxLength={256}
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  hint={register || resetToken || invite ? <PasswordRules value={password} invite={!!invite} /> : undefined}
                  autoComplete={register || resetToken ? 'new-password' : 'current-password'}
                />
                {error && <p className="access-alert" role="alert">{error}</p>}
                <Button type="submit" className="access-submit" loading={busy}>
                  {resetToken ? 'Сохранить пароль и войти' : invite ? title : register ? 'Создать команду' : 'Войти'}
                </Button>
                {!register && !invite && !resetToken && (
                  <p className="access-help-note">
                    Забыли пароль? Владелец команды может выпустить одноразовую ссылку для сброса в разделе «Команда».
                  </p>
                )}
              </form>
              {!invite && !resetToken && (
                <div
                  key={register ? 'register-foot' : 'login-foot'}
                  className="access-footer"
                  data-swapped={swapped ? 'true' : undefined}
                >
                  <span>{register ? 'Уже есть команда?' : 'Впервые в Реплике?'}</span>
                  <ButtonBase
                    type="button"
                    className="access-switch-btn"
                    disabled={busy}
                    onClick={() => {
                      if (cardRef.current && !morphingRef.current) {
                        settledHeightRef.current = cardRef.current.offsetHeight
                      }
                      const next = !register
                      syncedInitialRef.current = next
                      setError('')
                      setFields({})
                      setSwapped(true)
                      setRegister(next)
                      if (navigateGuest) navigateGuest(next ? '/register' : '/login')
                    }}
                  >
                    {register ? 'У меня есть аккаунт' : 'Регистрация команды'}
                  </ButtonBase>
                </div>
              )}
            </>
          )}
        </Panel>
      </div>
    </Center>
  )
}
