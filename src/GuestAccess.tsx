import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { Button, PasswordField, ReplicaMark, TextField } from '@replica/ui'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { expireTeamSession, getIdentity, signIn, subscribeUnauthorized, type Identity } from './apiClient'
import { sandbox } from './releaseRuntime'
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

const reveal = keyframes`from { opacity: 0; }`
const travel = keyframes`to { transform: translateX(212.5%); }`

export const SessionProgress = styled.div`
  min-height: 100svh;
  background: #f4f6f0;
  &::before {
    content: '';
    display: block;
    height: 2px;
    width: 32%;
    background: #103f36;
    opacity: .6;
    animation: ${reveal} 120ms ease 180ms backwards, ${travel} 1.3s ease-in-out 180ms infinite alternate;
  }
  @media (prefers-reduced-motion: reduce) {
    &::before { animation: none; }
  }
`

const Center = styled.main`
  min-height: 100vh;
  min-height: 100svh;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: start center;
  background: radial-gradient(ellipse at 72% 20%, #195548 0, transparent 52%),
    linear-gradient(145deg, #092b25, #103f36);
  color: #fff;
  @media (min-width: 960px) {
    grid-template-columns: minmax(0, 460px) minmax(0, 432px);
    justify-content: center;
    align-items: center;
    gap: clamp(40px, 7vw, 112px);
    padding: 48px;
  }
  .access-story {
    display: none;
    @media (min-width: 960px) { display: block; }
    font: 650 clamp(42px, 4vw, 60px)/1.08 Inter, system-ui, sans-serif;
    letter-spacing: -.05em;
    em { display: block; font: italic 1.06em/1.12 Georgia, serif; color: #d8f6a2; }
    svg { width: 100%; margin-top: 40px; }
  }
  @media (max-width: 959px) { padding: clamp(24px, 7vh, 80px) 16px 32px; }
  h1 { font-size: 30px; letter-spacing: -0.045em; line-height: 1.12; }
  strong { display: flex; gap: 12px; align-items: center; font-size: 22px; letter-spacing: -0.04em; }
  @media (max-width: 600px), (max-height: 480px) {
    padding: 20px 14px;
    @media (max-height: 600px) { padding-top: 10px; }
    h1 { font-size: clamp(24px, 7vw, 30px); }
    && input { font-size: 16px; min-height: 48px; }
    && button { min-height: 44px; }
  }
  @media (prefers-reduced-motion: no-preference) {
    > section { animation: ${reveal} 180ms ease-out; }
  }
  > section {
    width: min(100%, 432px);
    min-width: 0;
    padding: clamp(20px, 5vw, 32px);
    border-radius: 20px;
    box-shadow: 0 16px 48px -24px rgba(13,50,43,.18);
  }
  form { grid-template-columns: minmax(0, 1fr); }
  form > button { margin-top: 4px; }
  > section > button { margin-top: -8px; }
`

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

export function Access({ session, retry, invite, onSuccess, initialRegister = false, guestEmail, navigateGuest }: {
  session: Session; retry: () => void; invite?: string; onSuccess: (account: Identity) => void
  guestEmail?: { current: string }
  initialRegister?: boolean; navigateGuest?: (route: '/' | '/login' | '/register') => void
}) {
  const [fields, setFields] = useState<Record<string, string>>({})
  const [register, setRegister] = useState(initialRegister)
  const heading = useRef<HTMLHeadingElement>(null)
  const previousForm = useRef(register)
  useEffect(() => {
    if (previousForm.current === register) return
    previousForm.current = register
    heading.current?.focus({ preventScroll: true })
    heading.current?.closest('main')?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [register])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = invite ? 'Принять приглашение' : register ? 'Регистрация команды' : 'Вход'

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
    else if (register && body.password.length < 10) issues.password = 'В пароле должно быть не менее 10 символов.'
    setFields(issues)
    setError('')
    const first = Object.keys(issues)[0]
    if (first) {
      if (!register && !body.email && !body.password) setError('Введите email и пароль.')
      event.currentTarget.querySelector<HTMLInputElement>(`input[name="${first}"]`)?.focus()
      return
    }
    if (!body.name?.trim()) delete body.name
    setBusy(true)
    setError('')
    try {
      onSuccess(await signIn(invite ? `/invites/${encodeURIComponent(invite)}/accept` : register ? '/auth/register' : '/auth/login', body))
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  if (session === 'loading') {
    return <SessionProgress role="status" aria-busy="true" aria-label="Проверяем вход" />
  }
  return <Center lang="ru">
    <div className="access-story" aria-hidden="true">
      От слов<em>к поручениям</em>
      <svg viewBox="0 0 460 108" fill="none">
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M0 54 C110 ${54-i*8} 152 ${54+i*9} 230 54 S368 ${54-i*4} 460 54`}
            stroke="#d8f6a2" strokeOpacity={0.22 + i * 0.026} />
        ))}
      </svg>
    </div>
    <Panel>
    <strong>
      <ReplicaMark size={36} />
      Реплика
    </strong>
    {session === 'error' ? <>
        <p role="alert">Не удалось проверить сессию.</p>
        <Button onClick={retry}>Повторить</Button>
      </> : <>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {register && !invite && <p>Создайте пространство для встреч и поручений. Пригласить коллег можно позже.</p>}
        {invite && <p>Если у вас уже есть аккаунт, введите свой email и пароль. Для нового аккаунта укажите также имя.</p>}
        <form noValidate onSubmit={submit} onInput={event => {
          const input = event.target
          if (!(input instanceof HTMLInputElement)) return
          if (input.name === 'email' && guestEmail) guestEmail.current = input.value
          if (fields[input.name]) setFields(current => ({ ...current, [input.name]: '' }))
          setError('')
        }}>
          {register && <TextField name="teamName" error={fields.teamName} label="Название команды" required maxLength={150} autoComplete="organization" />}
          {(register || invite) && <TextField name="name" error={fields.name} label="Имя" required={register} maxLength={150} autoComplete="name" />}
          <TextField name="email" error={fields.email} defaultValue={guestEmail?.current} label="Email" type="email" required maxLength={254} autoComplete="username" />
          <PasswordField name="password" error={fields.password} label="Пароль" required maxLength={256}
            hint={register || invite ? 'Для нового аккаунта — не менее 10 символов' : undefined}
            autoComplete={register ? 'new-password' : 'current-password'} />
          {error && <p role="alert">{error}</p>}
          <Button type="submit" loading={busy}>{invite ? title : register ? 'Создать команду' : 'Войти'}</Button>
        </form>
        {!invite && <Button variant="secondary" disabled={busy} onClick={() => {
          if (navigateGuest) return navigateGuest(register ? '/login' : '/register')
          setError('')
          setFields({})
          setRegister(!register)
        }}>
          {register ? 'У меня есть аккаунт' : 'Регистрация команды'}
        </Button>}
        {navigateGuest && <Button variant="ghost" disabled={busy} onClick={() => navigateGuest('/')}>На главную</Button>}
      </>}
  </Panel></Center>
}
