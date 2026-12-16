import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { Button, ButtonBase, ReplicaMark, ConfirmDialog, PasswordField, Select, TextField } from '@replica/ui'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { apiJson, expireTeamSession, getIdentity, signIn, subscribeUnauthorized, type Identity, type Role, type User } from './apiClient'
import { routeHref, sandbox } from './releaseRuntime'
import { replicaTheme as theme } from './theme'

const labels: Record<Role, string> = {
  owner: 'Владелец', lead: 'Ведущий', member: 'Участник', viewer: 'Наблюдатель',
}
const options = (Object.keys(labels) as Role[]).map(value => ({ value, label: labels[value] }))

const Panel = styled.section`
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

const TeamLayout = styled.section`
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr);
  header p { margin: 0 0 8px; }
  h1 { margin: 0; font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px)); line-height: 1.12; letter-spacing: -0.045em; overflow-wrap: anywhere; }
  form { grid-template-columns: minmax(0, 1fr) 188px auto; align-items: end; }
  @media (max-width: 680px) {
    gap: 16px;
    form { grid-template-columns: minmax(0, 1fr); }
  }
`

const reveal = keyframes`from { opacity: 0; }`
const travel = keyframes`to { transform: translateX(212.5%); }`

const SessionProgress = styled.div`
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

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function message(error: unknown) {
  if (error instanceof Error && 'status' in error && Number(error.status) < 500) return error.message
  return 'Не удалось выполнить запрос. Проверьте соединение и повторите попытку.'
}

type Session = 'loading' | 'error' | 'login' | 'legacy' | Identity

export function useSession(enabled: boolean, apiBaseUrl: string) {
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

const Profile = styled.div`
  position: relative;
  min-width: 0;
  > button { color: inherit; background: transparent; border: 0; cursor: pointer; font: inherit;
    display: flex; align-items: center; gap: 8px;
    max-width: min(44vw, 300px); min-height: 44px;
    padding: 4px 8px; border-radius: 12px; transition: background-color 180ms ease; }
  > button:hover, > button[aria-expanded=true] { background: rgba(99, 144, 116, .14); }
  > button span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; }
  > button svg { flex: none; transition: transform 180ms ease; }
  > button[aria-expanded=true] svg { transform: rotate(180deg); }
  > button .rs-avatar { display: inline-flex; }
  > div { position: absolute; z-index: 4; right: 0; top: 100%; background: white; color: #173c31;
    padding: 16px; width: min(205px, 65vw); display: grid; gap: 8px; overflow-wrap: anywhere;
    border-radius: 16px; box-shadow: 0 8px 26px #102e2826; }
`

export function UserMenu({ account, logout, mobile }: { account: Identity; logout: () => void; mobile?: boolean }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  return <Profile onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
    onKeyDown={e => { if (open && e.key === 'Escape') { setOpen(false); trigger.current?.focus() } }}>
    <ButtonBase ref={trigger} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      {!mobile && <span className="rs-avatar" aria-hidden="true">{account.user.name.trim().slice(0, 1).toUpperCase()}</span>}
      <span>{account.user.name}{!mobile && ' · ' + labels[account.role]}</span>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </ButtonBase>
    {open && <div>
      <strong>{account.user.name} · {labels[account.role]}</strong>
      {account.team.name}
      <Button variant="secondary" onClick={logout}>Выйти</Button>
    </div>}
  </Profile>
}

type Member = User & { role: Role }
type Members = { members: Member[] }

export function Team({ account }: { account: Identity }) {
  const [pendingRemoval, setPendingRemoval] = useState<Member | null>(null)
  const [members, setMembers] = useState<Member[] | null>(null)
  const [role, setRole] = useState<Role>('member')
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await action() } catch (err) { setError(message(err)) } finally { setBusy(false) }
  }
  function load() {
    void run(async () => setMembers((await apiJson<Members>('/team/members')).members))
  }
  useEffect(load, [])

  function update(member: Member, next?: Role) {
    void run(async () => {
      const result = await apiJson<Members>(`/team/members/${encodeURIComponent(member.id)}`,
        next ? { role: next } : undefined, { method: next ? 'PATCH' : 'DELETE' })
      setMembers(result.members)
    })
  }
  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email')).trim()
    if (email && !emailPattern.test(email)) return setError('Проверьте адрес электронной почты.')
    setCopied('')
    setUrl('')
    void run(async () => {
      const { token } = await apiJson<{ token: string }>('/team/invites', email ? { email, role } : { role })
      if (!/^[a-f0-9]{64}$/i.test(token)) throw new Error()
      const path = location.pathname.replace(/\/$/, '') === '/les'
        ? '/les#/invite/' + token : routeHref('/invite/' + token)
      setUrl(new URL(path, location.origin).href)
    })
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied('Ссылка скопирована')
    } catch { setCopied('Выделите ссылку и скопируйте вручную.') }
  }

  if (!members) return <Panel>
    {error ? <><p role="alert">{error}</p><Button onClick={load}>Повторить</Button></>
      : <p role="status" aria-busy="true">Загружаем участников…</p>}
  </Panel>

  return <TeamLayout>
    <header>
      <p className="rs-eyebrow">Реплика / Команда</p>
      <h1>{account.team.name}</h1>
    </header>
    <Panel>
      <h2>Пригласить участника</h2>
      <form noValidate onSubmit={invite}>
        <TextField label="Email приглашённого (необязательно)" name="email" type="email" maxLength={254} />
        <Select label="Роль в команде" options={options} value={role} onChange={setRole} />
        <Button type="submit" disabled={busy}>Создать приглашение</Button>
      </form>
      {url && <>
        <TextField label="Ссылка на приглашение" readOnly value={url} onFocus={e => e.currentTarget.select()} />
        <Button variant="secondary" onClick={copy}>Скопировать ссылку</Button>
        {copied && <p role="status">{copied}</p>}
      </>}
      {error && <p role="alert">{error}</p>}
    </Panel>
    <Panel>
      <h2>Участники</h2>
      {members.map(member => <article key={member.id}>
        <div><strong>{member.name}</strong><span>{member.email}</span></div>
        {member.id === account.user.id ? <p>{labels[member.role]} · Вы</p> : <>
          <Select aria-label={`Роль: ${member.name}`} disabled={busy} options={options}
            value={member.role} onChange={next => update(member, next)} />
          <Button variant="danger" disabled={busy} onClick={() => setPendingRemoval(member)}>Удалить</Button>
        </>}
      </article>)}
    </Panel>
    {pendingRemoval && <ConfirmDialog open onClose={() => setPendingRemoval(null)}
      title={`Удалить участника «${pendingRemoval.name}» из команды?`}
      confirmLabel="Удалить"
      disabled={busy}
      onConfirm={() => {
        setPendingRemoval(null)
        update(pendingRemoval)
      }}
    />}
  </TeamLayout>
}
