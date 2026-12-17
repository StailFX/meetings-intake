import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { Button, ButtonBase, ConfirmDialog, Select, TextField } from '@replica/ui'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { apiJson, type Identity, type Role, type User } from './apiClient'
import { Access, Panel, emailPattern, message, useSession, type Session, type SessionControl } from './GuestAccess'
import { routeHref } from './releaseRuntime'
import { replicaTheme as theme, shimmerKeyframes, viewEnterKeyframes } from './theme'

export { Access, useSession, type Session, type SessionControl }

const labels: Record<Role, string> = {
  owner: 'Владелец', lead: 'Ведущий', member: 'Участник', viewer: 'Наблюдатель',
}
const options = (Object.keys(labels) as Role[]).map(value => ({ value, label: labels[value] }))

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

const menuPop = keyframes`
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: none;
  }
`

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
    border-radius: 16px; box-shadow: 0 8px 26px #102e2826; transform-origin: top right; }
  @media (prefers-reduced-motion: no-preference) {
    > div { animation: ${menuPop} 180ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards; }
  }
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

export type Member = User & { role: Role }
type Members = { members: Member[] }

export type TeamCache = {
  members?: Member[]
  loadedAt?: number
  pending?: Promise<Member[]>
}

export function prewarmTeamMembers(cache: TeamCache): Promise<Member[]> {
  if (cache.pending) return cache.pending
  const promise = apiJson<Members>('/team/members')
    .then(data => {
      cache.members = data.members
      cache.loadedAt = Date.now()
      return data.members
    })
    .finally(() => {
      if (cache.pending === promise) cache.pending = undefined
    })
  cache.pending = promise
  void promise.catch(() => {})
  return promise
}

const MembersBody = styled.div<{ $animate?: boolean }>`
  display: grid;
  gap: 20px;
  min-width: 0;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${({ $animate }) =>
      $animate ? `${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards` : 'none'};
  }
  @media (max-width: 680px) {
    gap: 16px;
  }
`

const MembersSkeleton = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
  @media (max-width: 680px) {
    gap: 16px;
  }
`

const MemberSkeletonRow = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;
  align-items: center;
  border-top: 1px solid ${theme.border};
  padding-top: 20px;
  grid-template-columns: minmax(0, 1fr) 188px 104px;
  > div {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  @media (max-width: 680px) {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    padding-top: 16px;
    > div { grid-column: 1 / -1; }
  }
`

const TeamSkeletonBar = styled.span<{ $w: string; $h: string; $r?: string }>`
  display: block;
  width: ${({ $w }) => $w};
  height: ${({ $h }) => $h};
  border-radius: ${({ $r }) => $r ?? '8px'};
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  @media (prefers-reduced-motion: reduce) {
    animation: none !important;
  }
`

const MembersErrorBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid ${theme.border};
  padding-top: 20px;
`

export function Team({ account, cache }: { account: Identity; cache?: TeamCache }) {
  const hadInitialMembers = useRef(Boolean(cache?.members)).current
  const [pendingRemoval, setPendingRemoval] = useState<Member | null>(null)
  const [members, setMembers] = useState<Member[] | null>(() => cache?.members ?? null)
  const [loadError, setLoadError] = useState('')
  const [role, setRole] = useState<Role>('member')
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  const load = useCallback((usePrewarmed = false) => {
    setLoadError('')
    if (usePrewarmed && cache?.members && !cache.pending && cache.loadedAt && Date.now() - cache.loadedAt < 2000) {
      return
    }
    const promise = usePrewarmed && cache?.pending
      ? cache.pending
      : apiJson<Members>('/team/members').then(data => {
          if (cache) {
            cache.members = data.members
            cache.loadedAt = Date.now()
          }
          return data.members
        })
    void promise
      .then(list => {
        if (!alive.current) return
        setMembers(list)
        setLoadError('')
      })
      .catch(err => {
        if (!alive.current) return
        setLoadError(message(err))
      })
  }, [cache])

  useEffect(() => {
    load(true)
  }, [load])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await action() } catch (err) { setError(message(err)) } finally { setBusy(false) }
  }

  function update(member: Member, next?: Role) {
    void run(async () => {
      const result = await apiJson<Members>(`/team/members/${encodeURIComponent(member.id)}`,
        next ? { role: next } : undefined, { method: next ? 'PATCH' : 'DELETE' })
      if (cache) {
        cache.members = result.members
        cache.loadedAt = Date.now()
      }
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

  return <TeamLayout>
    <header className="rs-pagehead">
      <div>
        <p className="rs-eyebrow">Реплика / Команда</p>
        <h1>{account.team.name}</h1>
      </div>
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
      {members ? (
        <MembersBody $animate={!hadInitialMembers}>
          {members.map(member => <article key={member.id}>
            <div><strong>{member.name}</strong><span>{member.email}</span></div>
            {member.id === account.user.id ? <p>{labels[member.role]} · Вы</p> : <>
              <Select aria-label={`Роль: ${member.name}`} disabled={busy} options={options}
                value={member.role} onChange={next => update(member, next)} />
              <Button variant="danger" disabled={busy} onClick={() => setPendingRemoval(member)}>Удалить</Button>
            </>}
          </article>)}
        </MembersBody>
      ) : loadError ? (
        <MembersErrorBox>
          <p role="alert">{loadError}</p>
          <Button type="button" variant="secondary" onClick={() => load(false)}>Повторить</Button>
        </MembersErrorBox>
      ) : (
        <MembersSkeleton role="status" aria-busy="true">
          <span className="rs-sr-only">Загружаем участников…</span>
          {[0, 1].map(i => (
            <MemberSkeletonRow key={i} aria-hidden="true">
              <div>
                <TeamSkeletonBar $w={i === 0 ? '156px' : '132px'} $h="16px" />
                <TeamSkeletonBar $w={i === 0 ? '210px' : '184px'} $h="13px" />
              </div>
              <TeamSkeletonBar $w="100%" $h="40px" $r="10px" />
              <TeamSkeletonBar $w="100%" $h="40px" $r="10px" />
            </MemberSkeletonRow>
          ))}
        </MembersSkeleton>
      )}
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
