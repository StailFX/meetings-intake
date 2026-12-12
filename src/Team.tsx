import styled from '@emotion/styled'
import { Button, Dialog, PasswordField, Select, TextField } from '@replica/ui'
import { useEffect, useState, type FormEvent } from 'react'
import { apiJson, expireTeamSession, getIdentity, signIn, subscribeUnauthorized, type Identity, type Role, type User } from './apiClient'
import { routeHref, sandbox } from './releaseRuntime'

const labels: Record<Role, string> = {
  owner: 'Владелец', lead: 'Ведущий', member: 'Участник', viewer: 'Наблюдатель',
}
const options = (Object.keys(labels) as Role[]).map(value => ({ value, label: labels[value] }))

const Panel = styled.section`
  box-sizing: border-box;
  background: white;
  color: #173c31;
  font: 15px/1.45 system-ui, sans-serif;
  padding: clamp(16px, 4vw, 32px);
  border-radius: 22px;
  border: 1px solid #dae6df;
  overflow-wrap: anywhere;
  display: grid;
  gap: 18px;
  form, article { display: grid; gap: 14px; min-width: 0; }
  article { border-top: 1px solid #dae6df; padding-top: 16px; }
  h1, h2, p { margin: 0; }
  h2 { font-size: 18px; }
  [role=alert] { color: #a52922; }
  @media (min-width: 1050px) {
    article { grid-template-columns: minmax(0, 1fr) 190px auto; align-items: center; }
  }
`
const Center = styled.main`
  min-height: 100vh;
  min-height: 100svh;
  box-sizing: border-box;
  display: grid;
  place-items: start center;
  background: #f3f7f4;
  padding: clamp(32px, 12vh, 132px) 16px 32px;
  h1 { font-size: 30px; letter-spacing: -0.035em; }
  strong { display: flex; gap: 10px; align-items: center; font-size: 19px; }
  svg { background: #d8f6a2; border-radius: 10px; }
  > section { width: min(100%, 430px); min-width: 0; }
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

export function Access({ session, retry, invite, onSuccess }: {
  session: Session; retry: () => void; invite?: string; onSuccess: (account: Identity) => void
}) {
  const [register, setRegister] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = invite ? 'Принять приглашение' : register ? 'Регистрация команды' : 'Вход'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body: Record<string, string> = {}
    new FormData(event.currentTarget).forEach((value, key) => { body[key] = String(value) })
    body.email = body.email.trim()
    if (!body.email || !body.password) return setError('Введите email и пароль.')
    if (!emailPattern.test(body.email)) return setError('Проверьте адрес электронной почты.')
    if (register && (!body.name.trim() || !body.teamName.trim())) return setError('Укажите имя и название команды.')
    if (register && body.password.length < 10) return setError('В пароле должно быть не менее 10 символов.')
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

  return <Center><Panel>
    <strong>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <path d="M9 15v6m6-11v16m6-11v6m6-11v16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
      Реплика
    </strong>
    {session === 'loading' ? <p role="status">Открываем рабочее пространство…</p>
      : session === 'error' ? <>
        <p role="alert">Не удалось проверить сессию.</p>
        <Button onClick={retry}>Повторить</Button>
      </> : <>
        <h1>{title}</h1>
        {invite && <p>Если у вас уже есть аккаунт, введите свой email и пароль. Для нового аккаунта укажите также имя.</p>}
        <form noValidate onSubmit={submit}>
          {register && <TextField name="teamName" label="Название команды" required maxLength={150} autoComplete="organization" />}
          {(register || invite) && <TextField name="name" label="Имя" required={register} maxLength={150} autoComplete="name" />}
          <TextField name="email" label="Email" type="email" required maxLength={254} autoComplete="username" />
          <PasswordField name="password" label="Пароль" required maxLength={256}
            hint={register || invite ? 'Для нового аккаунта — не менее 10 символов' : undefined}
            autoComplete={register ? 'new-password' : 'current-password'} />
          {error && <p role="alert">{error}</p>}
          <Button type="submit" loading={busy}>{invite ? title : register ? 'Создать команду' : 'Войти'}</Button>
        </form>
        {!invite && <Button variant="ghost" disabled={busy} onClick={() => { setError(''); setRegister(!register) }}>
          {register ? 'У меня есть аккаунт' : 'Регистрация команды'}
        </Button>}
      </>}
  </Panel></Center>
}

const Profile = styled.div`
  position: relative;
  min-width: 0;
  > button { color: inherit; background: transparent; border: 0; cursor: pointer; font: inherit;
    max-width: min(44vw, 300px); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; padding: 9px; }
  > div { position: absolute; z-index: 4; right: 0; top: 100%; background: white; color: #173c31;
    padding: 16px; width: min(205px, 65vw); display: grid; gap: 8px; overflow-wrap: anywhere;
    border-radius: 16px; box-shadow: 0 8px 26px #102e2826; }
`

export function UserMenu({ account, logout, mobile }: { account: Identity; logout: () => void; mobile?: boolean }) {
  const [open, setOpen] = useState(false)
  return <Profile onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
    onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      {account.user.name}{!mobile && ' · ' + labels[account.role]} ▾
    </button>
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

  return <Panel>
    <h1>Команда · {account.team.name}</h1>
    <form noValidate onSubmit={invite}>
      <TextField label="Email приглашённого (необязательно)" name="email" type="email" maxLength={254} />
      <Select label="Роль в команде" options={options} value={role} onChange={setRole} />
      <Button type="submit" disabled={busy}>Создать приглашение</Button>
    </form>
    {url && <>
      <TextField label="Ссылка на приглашение" readOnly value={url} onFocus={e => e.currentTarget.select()} />
      <Button variant="secondary" onClick={copy}>Скопировать ссылку</Button>
      <p role="status">{copied}</p>
    </>}
    {error && <p role="alert">{error}</p>}
    <h2>Участники</h2>
    {members.map(member => <article key={member.id}>
      <div><strong>{member.name}</strong><br />{member.email}</div>
      {member.id === account.user.id ? <p>{labels[member.role]} · Вы</p> : <>
        <Select aria-label={`Роль: ${member.name}`} disabled={busy} options={options}
          value={member.role} onChange={next => update(member, next)} />
        <Button variant="danger" disabled={busy} onClick={() => setPendingRemoval(member)}>Удалить</Button>
      </>}
    </article>)}
    {pendingRemoval && <Dialog open role="alertdialog" onClose={() => setPendingRemoval(null)}
      title={`Удалить участника «${pendingRemoval.name}» из команды?`}
      footer={<>
        <Button data-autofocus variant="secondary" onClick={() => setPendingRemoval(null)}>Отмена</Button>
        <Button variant="danger" disabled={busy} onClick={() => {
          setPendingRemoval(null)
          update(pendingRemoval)
        }}>Удалить</Button>
      </>}
    />}
  </Panel>
}
