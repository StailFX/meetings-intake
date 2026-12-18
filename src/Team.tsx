import { PasswordRules, passwordError } from './PasswordRules'
import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { Button, ButtonBase, Dialog, PasswordField, ProgressBar, Select, TextField } from '@replica/ui'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  apiJson,
  changePassword,
  createTeam,
  getTeamBilling,
  notifyEntity,
  renameTeam,
  updateProfile,
  updateTeamPlan,
  type CreatedInvite,
  type Identity,
  type InviteStatus,
  type PasswordResetLink,
  type Role,
  type TeamBilling,
  type TeamInvite,
  type TeamPlan,
  type User,
} from './apiClient'
import { Access, Panel, emailPattern, message, useSession, type Session, type SessionControl } from './GuestAccess'
import { routeHref } from './releaseRuntime'
import { replicaTheme as theme, shimmerKeyframes, viewEnterKeyframes } from './theme'

export { Access, useSession, type Session, type SessionControl }

const labels: Record<Role, string> = {
  owner: 'Владелец', lead: 'Ведущий', member: 'Участник', viewer: 'Наблюдатель',
}
const options = (Object.keys(labels) as Role[]).map(value => ({ value, label: labels[value] }))

const inviteStatusLabels: Record<InviteStatus, string> = {
  active: 'Активно',
  used: 'Использовано',
  expired: 'Истекло',
  revoked: 'Отозвано',
}

function formatShortDate(iso?: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

function pluralTasks(count: number) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} открытых поручений`
  if (mod10 === 1) return `${count} открытое поручение`
  if (mod10 >= 2 && mod10 <= 4) return `${count} открытых поручения`
  return `${count} открытых поручений`
}

function buildPublicLink(kind: 'invite' | 'reset-password', token: string) {
  const suffix = `/${kind}/${token}`
  const path = location.pathname.replace(/\/$/, '') === '/les' ? `/les#${suffix}` : routeHref(suffix)
  return new URL(path, location.origin).href
}

const TeamLayout = styled.section`
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr);
  header p { margin: 0 0 8px; }
  h1 { margin: 0; font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px)); line-height: 1.12; letter-spacing: -0.045em; overflow-wrap: anywhere; }
  .tm-head-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
  }
  .tm-rename-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    gap: 12px;
    align-items: end;
  }
  .tm-invite-form {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 188px auto;
    gap: 16px;
    align-items: end;
  }
  .tm-member-row {
    grid-template-columns: minmax(0, 1fr) 188px auto;
  }
  .tm-member-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }
  .tm-member-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
  }
  .tm-task-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    background: #eef4ec;
    color: ${theme.pine};
  }
  .tm-readonly-note {
    font-size: 14px;
    color: ${theme.muted};
  }
  .tm-invites-section {
    display: grid;
    gap: 12px;
    border-top: 1px solid ${theme.border};
    padding-top: 18px;
  }
  .tm-invites-section h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 640;
    color: ${theme.ink};
  }
  .tm-invite-list {
    display: grid;
    gap: 10px;
  }
  .tm-invite-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid ${theme.border};
    background: #fafcf9;
  }
  .tm-invite-info {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .tm-invite-primary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    font-size: 14px;
  }
  .tm-invite-sub {
    font-size: 12.5px;
    color: ${theme.muted};
  }
  .tm-invite-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .tm-status-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
  }
  .tm-status-badge[data-status='active'] { background: #e6f4ea; color: #196444; }
  .tm-status-badge[data-status='used'] { background: #edf1ef; color: #475d56; }
  .tm-status-badge[data-status='expired'] { background: #fef3e1; color: #8c5310; }
  .tm-status-badge[data-status='revoked'] { background: #fceae8; color: #9c2f27; }
  .tm-link-box {
    display: grid;
    gap: 10px;
    padding: 14px;
    border-radius: 12px;
    background: #f5f9f3;
    border: 1px solid #d9e6d5;
  }
  .tm-link-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }
  .tm-plan-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }
  .tm-plan-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: #e6f4ea;
    color: #196444;
  }
  .tm-plan-badge[data-plan='free'] {
    background: #eef1ef;
    color: #465b53;
  }
  .tm-plan-usage {
    display: grid;
    gap: 8px;
  }
  .tm-plan-quota {
    margin: 0;
    font-size: 14px;
    color: ${theme.ink};
    font-variant-numeric: tabular-nums;
  }
  .tm-plan-cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .tm-plan-card {
    display: grid;
    gap: 6px;
    padding: 14px 16px;
    border-radius: 14px;
    border: 1.5px solid ${theme.border};
    background: #fafcf9;
    text-align: left;
    align-content: start;
    transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  }
  .tm-plan-card[data-active='true'] {
    border-color: ${theme.pine};
    background: #f2f8f1;
    box-shadow: 0 6px 18px -12px rgba(16, 63, 54, 0.32);
  }
  .tm-plan-card-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .tm-plan-card-head strong {
    font-size: 16px;
    color: ${theme.ink};
  }
  .tm-plan-price {
    font-size: 13px;
    font-weight: 650;
    color: ${theme.pine};
  }
  .tm-plan-desc {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: ${theme.muted};
  }
  .tm-plan-action {
    margin-top: 6px;
    justify-self: start;
  }
  @media (max-width: 780px) {
    .tm-member-row {
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .tm-member-actions {
      grid-column: 1 / -1;
      justify-content: flex-start;
    }
  }
  @media (max-width: 680px) {
    gap: 16px;
    .tm-invite-form,
    .tm-rename-form,
    .tm-plan-cards {
      grid-template-columns: minmax(0, 1fr);
    }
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
  > div { position: absolute; z-index: 25; right: 0; top: 100%; margin-top: 4px; background: white; color: #173c31;
    padding: 14px; width: min(272px, 84vw); display: grid; gap: 10px; overflow-wrap: anywhere;
    border-radius: 16px; border: 1px solid rgba(16, 63, 54, 0.1); box-shadow: 0 12px 32px rgba(16, 46, 40, 0.18);
    transform-origin: top right; }
  @media (prefers-reduced-motion: no-preference) {
    > div { animation: ${menuPop} 180ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards; }
  }
  .um-head {
    display: grid;
    gap: 2px;
    padding-bottom: 8px;
    border-bottom: 1px solid ${theme.border};
  }
  .um-head strong { font-size: 14px; line-height: 1.3; }
  .um-sub { font-size: 12.5px; color: ${theme.muted}; }
  .um-section {
    display: grid;
    gap: 4px;
    padding-bottom: 8px;
    border-bottom: 1px solid ${theme.border};
  }
  .um-label {
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: ${theme.muted};
    padding: 0 6px 2px;
  }
  .um-team-btn,
  .um-action-btn {
    width: 100%;
    justify-content: space-between;
    text-align: left;
    min-height: 36px;
    padding: 6px 8px;
    border-radius: 10px;
    font-size: 13.5px;
    color: #173c31;
    background: transparent;
  }
  .um-team-btn:hover:not(:disabled),
  .um-action-btn:hover:not(:disabled) {
    background: #eef4ec;
  }
  .um-team-btn[aria-current='true'] {
    background: #e8f2e7;
    font-weight: 600;
  }
  .um-team-name {
    display: grid;
    gap: 1px;
    min-width: 0;
  }
  .um-team-role {
    font-size: 11.5px;
    font-weight: 400;
    color: ${theme.muted};
  }
  .um-check {
    color: ${theme.pine};
    font-weight: 700;
    flex: none;
  }
  .um-actions {
    display: grid;
    gap: 4px;
  }
`

const DialogStack = styled.div`
  display: grid;
  gap: 18px;
  .tm-dialog-section {
    display: grid;
    gap: 12px;
  }
  .tm-dialog-section + .tm-dialog-section {
    padding-top: 16px;
    border-top: 1px solid ${theme.border};
  }
  .tm-dialog-section h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    color: ${theme.ink};
  }
  .tm-dialog-note {
    margin: 0;
    font-size: 13.5px;
    color: ${theme.muted};
    line-height: 1.45;
  }
  .tm-dialog-warn {
    margin: 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: #fef6e7;
    border: 1px solid #f0d7a6;
    color: #7c4a0c;
    font-size: 13.5px;
    line-height: 1.45;
  }
  .tm-dialog-ok {
    margin: 0;
    font-size: 13.5px;
    color: #196444;
    font-weight: 500;
  }
  .tm-dialog-err {
    margin: 0;
    font-size: 13.5px;
    color: #a52922;
  }
  .tm-dialog-form {
    display: grid;
    gap: 12px;
  }
  .tm-dialog-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
`

export function UserMenu({
  account,
  logout,
  onSwitchTeam,
  onAccountUpdated,
  switchingTeam = false,
  mobile,
}: {
  account: Identity
  logout: () => void
  onSwitchTeam?: (teamId: string) => void
  onAccountUpdated?: (next: Identity, toast?: string) => void
  switchingTeam?: boolean
  mobile?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  const [displayName, setDisplayName] = useState(account.user.name)
  const [nameBusy, setNameBusy] = useState(false)
  const [nameMsg, setNameMsg] = useState('')
  const [nameErr, setNameErr] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')

  const [newTeamName, setNewTeamName] = useState('')
  const [teamBusy, setTeamBusy] = useState(false)
  const [teamErr, setTeamErr] = useState('')

  useEffect(() => {
    setDisplayName(account.user.name)
  }, [account.user.name])

  const teams = account.teams && account.teams.length > 0
    ? account.teams
    : [{ id: account.team.id, name: account.team.name, role: account.role }]

  function openProfileModal() {
    setOpen(false)
    setDisplayName(account.user.name)
    setNameMsg('')
    setNameErr('')
    setCurrentPassword('')
    setNewPassword('')
    setPwMsg('')
    setPwErr('')
    setProfileOpen(true)
  }

  function openCreateTeamModal() {
    setOpen(false)
    setNewTeamName('')
    setTeamErr('')
    setCreateOpen(true)
  }

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = displayName.trim()
    if (!trimmed) {
      setNameErr('Введите имя.')
      return
    }
    setNameBusy(true)
    setNameErr('')
    setNameMsg('')
    try {
      const { account: updated, syncedTasks } = await updateProfile(trimmed)
      const statusText = syncedTasks > 0
        ? `Имя обновлено и синхронизировано на ${syncedTasks} поручениях.`
        : 'Имя обновлено.'
      setNameMsg(statusText)
      onAccountUpdated?.(updated, statusText)
    } catch (err) {
      setNameErr(message(err))
    } finally {
      setNameBusy(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!currentPassword) {
      setPwErr('Введите текущий пароль.')
      return
    }
    const issue = passwordError(newPassword)
    if (issue) {
      setPwErr(issue)
      return
    }
    setPwBusy(true)
    setPwErr('')
    setPwMsg('')
    try {
      const updated = await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setPwMsg('Пароль обновлён. Остальные сессии завершены.')
      onAccountUpdated?.(updated, 'Пароль обновлён')
    } catch (err) {
      setPwErr(message(err))
    } finally {
      setPwBusy(false)
    }
  }

  async function submitNewTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = newTeamName.trim()
    if (!trimmed) {
      setTeamErr('Введите название команды.')
      return
    }
    setTeamBusy(true)
    setTeamErr('')
    try {
      const created = await createTeam(trimmed)
      setCreateOpen(false)
      onAccountUpdated?.(created, `Команда «${created.team.name}» создана`)
    } catch (err) {
      setTeamErr(message(err))
    } finally {
      setTeamBusy(false)
    }
  }

  return <>
    <Profile
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
      onKeyDown={e => { if (open && e.key === 'Escape') { setOpen(false); trigger.current?.focus() } }}
    >
      <ButtonBase ref={trigger} type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {!mobile && <span className="rs-avatar" aria-hidden="true">{account.user.name.trim().slice(0, 1).toUpperCase()}</span>}
        <span>{account.user.name}{!mobile && ' · ' + labels[account.role]}</span>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </ButtonBase>
      {open && <div>
        <div className="um-head">
          <strong>{account.user.name} · {labels[account.role]}</strong>
          <span className="um-sub">{account.team.name}</span>
          <span className="um-sub">{account.user.email}</span>
        </div>
        {teams.length > 1 && onSwitchTeam && (
          <div className="um-section">
            <span className="um-label">Команды</span>
            {teams.map(team => {
              const active = team.id === account.team.id
              return (
                <ButtonBase
                  key={team.id}
                  type="button"
                  className="um-team-btn"
                  aria-current={active ? 'true' : undefined}
                  disabled={active || switchingTeam}
                  onClick={() => {
                    setOpen(false)
                    onSwitchTeam(team.id)
                  }}
                >
                  <span className="um-team-name">
                    <span>{team.name}</span>
                    <span className="um-team-role">{labels[team.role]}</span>
                  </span>
                  {active && <span className="um-check" aria-hidden="true">✓</span>}
                </ButtonBase>
              )
            })}
          </div>
        )}
        <div className="um-actions">
          {onAccountUpdated && (
            <>
              <ButtonBase type="button" className="um-action-btn" onClick={openCreateTeamModal}>
                <span>+ Новая команда</span>
              </ButtonBase>
              <ButtonBase type="button" className="um-action-btn" onClick={openProfileModal}>
                <span>Профиль и пароль</span>
              </ButtonBase>
            </>
          )}
          <Button variant="secondary" onClick={() => { setOpen(false); logout() }}>Выйти</Button>
        </div>
      </div>}
    </Profile>

    <Dialog
      open={createOpen}
      onClose={() => { if (!teamBusy) setCreateOpen(false) }}
      title="Создать новую команду"
      description="Вы станете владельцем нового пространства. Текущие команды сохранятся в переключателе."
      width={460}
    >
      <DialogStack>
        <form className="tm-dialog-form" noValidate onSubmit={submitNewTeam}>
          <TextField
            label="Название команды"
            name="teamName"
            placeholder="Например, Команда запуска"
            value={newTeamName}
            onChange={e => { setNewTeamName(e.target.value); setTeamErr('') }}
            maxLength={150}
            required
          />
          {teamErr && <p className="tm-dialog-err" role="alert">{teamErr}</p>}
          <div className="tm-dialog-row">
            <Button type="button" variant="secondary" disabled={teamBusy} onClick={() => setCreateOpen(false)}>Отмена</Button>
            <Button type="submit" loading={teamBusy}>Создать команду</Button>
          </div>
        </form>
      </DialogStack>
    </Dialog>

    <Dialog
      open={profileOpen}
      onClose={() => { if (!nameBusy && !pwBusy) setProfileOpen(false) }}
      title="Профиль и пароль"
      description={account.user.email}
      width={480}
    >
      <DialogStack>
        <div className="tm-dialog-section">
          <h3>Имя в командах</h3>
          <p className="tm-dialog-note">Новое имя автоматически обновится на назначенных вам поручениях.</p>
          <form className="tm-dialog-form" noValidate onSubmit={saveName}>
            <TextField
              label="Имя"
              name="displayName"
              value={displayName}
              onChange={e => { setDisplayName(e.target.value); setNameErr(''); setNameMsg('') }}
              maxLength={150}
              required
            />
            {nameErr && <p className="tm-dialog-err" role="alert">{nameErr}</p>}
            {nameMsg && <p className="tm-dialog-ok" role="status">{nameMsg}</p>}
            <div className="tm-dialog-row">
              <Button type="submit" loading={nameBusy}>Сохранить имя</Button>
            </div>
          </form>
        </div>
        <div className="tm-dialog-section">
          <h3>Смена пароля</h3>
          <form className="tm-dialog-form" noValidate onSubmit={savePassword}>
            <PasswordField
              label="Текущий пароль"
              name="currentPassword"
              value={currentPassword}
              onChange={e => { setCurrentPassword(e.target.value); setPwErr(''); setPwMsg('') }}
              autoComplete="current-password"
              required
            />
            <PasswordField
              label="Новый пароль"
              name="newPassword"
              value={newPassword}
              onChange={e => { setNewPassword(e.target.value); setPwErr(''); setPwMsg('') }}
              hint={<PasswordRules value={newPassword} />}
              autoComplete="new-password"
              required
            />
            {pwErr && <p className="tm-dialog-err" role="alert">{pwErr}</p>}
            {pwMsg && <p className="tm-dialog-ok" role="status">{pwMsg}</p>}
            <div className="tm-dialog-row">
              <Button type="submit" variant="secondary" loading={pwBusy}>Обновить пароль</Button>
            </div>
          </form>
        </div>
      </DialogStack>
    </Dialog>
  </>
}

export type Member = User & { role: Role; joinedAt?: string; openTaskCount?: number }
type Members = { members: Member[]; reassignedTasks?: number }
type InvitesResponse = { invites: TeamInvite[] }

export type TeamCache = {
  members?: Member[]
  invites?: TeamInvite[]
  loadedAt?: number
  pending?: Promise<Member[]>
  pendingInvites?: Promise<TeamInvite[]>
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

export function Team({
  account,
  cache,
  onAccountUpdated,
}: {
  account: Identity
  cache?: TeamCache
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const isOwner = account.role === 'owner'
  const hadInitialMembers = useRef(Boolean(cache?.members)).current
  const [pendingRemoval, setPendingRemoval] = useState<Member | null>(null)
  const [reassignTo, setReassignTo] = useState('')
  const [members, setMembers] = useState<Member[] | null>(() => cache?.members ?? null)
  const [invites, setInvites] = useState<TeamInvite[] | null>(() => cache?.invites ?? null)
  const [sessionInviteUrls, setSessionInviteUrls] = useState<Record<string, string>>({})
  const [loadError, setLoadError] = useState('')
  const [role, setRole] = useState<Role>('member')
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [renaming, setRenaming] = useState(false)
  const [teamNameInput, setTeamNameInput] = useState(account.team.name)
  const [renameErr, setRenameErr] = useState('')

  const [resetDialog, setResetDialog] = useState<{ userName: string; email: string; url: string; expiresAt: string } | null>(null)
  const [resetCopied, setResetCopied] = useState('')

  const initialPlan: TeamPlan = account.team.plan === 'free' ? 'free' : 'team'
  const [billing, setBilling] = useState<TeamBilling>(() => ({
    plan: initialPlan,
    monthlyRunsUsed: account.team.monthlyRunsUsed ?? 0,
    monthlyRunsLimit: account.team.monthlyRunsLimit ?? (initialPlan === 'free' ? 3 : 30),
  }))
  const [planBusy, setPlanBusy] = useState(false)
  const [planError, setPlanError] = useState('')
  const [planStatus, setPlanStatus] = useState('')

  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  useEffect(() => {
    setTeamNameInput(account.team.name)
  }, [account.team.name])

  useEffect(() => {
    const nextPlan: TeamPlan = account.team.plan === 'free' ? 'free' : 'team'
    setBilling(prev => ({
      plan: account.team.plan ?? prev.plan,
      monthlyRunsUsed: account.team.monthlyRunsUsed ?? prev.monthlyRunsUsed,
      monthlyRunsLimit: account.team.monthlyRunsLimit ?? (nextPlan === 'free' ? 3 : 30),
    }))
  }, [account.team.plan, account.team.monthlyRunsUsed, account.team.monthlyRunsLimit])

  useEffect(() => {
    void getTeamBilling().then(data => {
      if (alive.current && data) setBilling(data)
    })
  }, [account.team.id])

  const loadInvites = useCallback(() => {
    if (!isOwner) return
    void apiJson<InvitesResponse>('/team/invites')
      .then(data => {
        if (!alive.current || !Array.isArray(data?.invites)) return
        if (cache) cache.invites = data.invites
        setInvites(data.invites)
      })
      .catch(() => {
        // Older mock backends may not implement GET /team/invites; keep invite creation working.
      })
  }, [cache, isOwner])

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
    loadInvites()
  }, [load, loadInvites])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await action() } catch (err) { setError(message(err)) } finally { setBusy(false) }
  }

  function update(member: Member, next?: Role, reassignUserId?: string) {
    void run(async () => {
      const query = !next && reassignUserId ? `?reassignToUserId=${encodeURIComponent(reassignUserId)}` : ''
      const result = await apiJson<Members>(
        `/team/members/${encodeURIComponent(member.id)}${query}`,
        next ? { role: next } : undefined,
        { method: next ? 'PATCH' : 'DELETE' },
      )
      if (cache) {
        cache.members = result.members
        cache.loadedAt = Date.now()
      }
      setMembers(result.members)
      if (!next && (result.reassignedTasks ?? 0) > 0) {
        notifyEntity('task')
      }
    })
  }

  function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email')).trim()
    if (email && !emailPattern.test(email)) return setError('Проверьте адрес электронной почты.')
    setCopied('')
    setUrl('')
    void run(async () => {
      const created = await apiJson<CreatedInvite>('/team/invites', email ? { email, role } : { role })
      if (!/^[a-f0-9]{64}$/i.test(created.token)) throw new Error()
      const href = buildPublicLink('invite', created.token)
      setUrl(href)
      if (created.id) {
        setSessionInviteUrls(prev => ({ ...prev, [created.id!]: href }))
      }
      loadInvites()
    })
  }

  function handleRevokeInvite(inviteId: string) {
    void run(async () => {
      const result = await apiJson<InvitesResponse>(
        `/team/invites/${encodeURIComponent(inviteId)}`,
        undefined,
        { method: 'DELETE' },
      )
      if (cache) cache.invites = result.invites
      setInvites(result.invites)
    })
  }

  function handleReissueInvite(inviteId: string) {
    setCopied('')
    void run(async () => {
      const result = await apiJson<CreatedInvite>(
        `/team/invites/${encodeURIComponent(inviteId)}/reissue`,
        {},
      )
      if (!/^[a-f0-9]{64}$/i.test(result.token)) throw new Error()
      const href = buildPublicLink('invite', result.token)
      setUrl(href)
      if (result.id) {
        setSessionInviteUrls(prev => ({ ...prev, [result.id!]: href }))
      }
      if (Array.isArray(result.invites)) {
        if (cache) cache.invites = result.invites
        setInvites(result.invites)
      } else {
        loadInvites()
      }
    })
  }

  function handleIssuePasswordReset(member: Member) {
    setResetCopied('')
    void run(async () => {
      const data = await apiJson<PasswordResetLink>(
        `/team/members/${encodeURIComponent(member.id)}/password-reset`,
        {},
      )
      const href = buildPublicLink('reset-password', data.token)
      setResetDialog({
        userName: data.userName || member.name,
        email: data.email || member.email,
        url: href,
        expiresAt: data.expiresAt,
      })
    })
  }

  async function changePlan(nextPlan: TeamPlan) {
    if (!isOwner || planBusy || billing.plan === nextPlan) return
    setPlanBusy(true)
    setPlanError('')
    setPlanStatus('')
    try {
      const updated = await updateTeamPlan(nextPlan)
      if (!alive.current) return
      const resolvedPlan: TeamPlan = updated.team.plan === 'free' ? 'free' : 'team'
      setBilling({
        plan: resolvedPlan,
        monthlyRunsUsed: updated.team.monthlyRunsUsed ?? billing.monthlyRunsUsed,
        monthlyRunsLimit: updated.team.monthlyRunsLimit ?? (resolvedPlan === 'free' ? 3 : 30),
      })
      const label = resolvedPlan === 'team' ? 'Team' : 'Free'
      setPlanStatus(`Тариф переключён на ${label}.`)
      onAccountUpdated?.(updated, `Тариф команды изменён на ${label}`)
    } catch (err) {
      if (alive.current) setPlanError(message(err))
    } finally {
      if (alive.current) setPlanBusy(false)
    }
  }

  async function saveTeamName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = teamNameInput.trim()
    if (!trimmed) {
      setRenameErr('Введите название команды.')
      return
    }
    setBusy(true)
    setRenameErr('')
    try {
      const updated = await renameTeam(trimmed)
      setRenaming(false)
      onAccountUpdated?.(updated, `Команда переименована в «${updated.team.name}»`)
    } catch (err) {
      setRenameErr(message(err))
    } finally {
      setBusy(false)
    }
  }

  async function copyText(target: string, onDone: (msg: string) => void) {
    try {
      await navigator.clipboard.writeText(target)
      onDone('Ссылка скопирована')
    } catch {
      onDone('Выделите ссылку и скопируйте вручную.')
    }
  }

  function openRemoval(member: Member) {
    setReassignTo('')
    setPendingRemoval(member)
  }

  const reassignOptions = pendingRemoval && members
    ? [
        { value: '', label: 'Оставить без переназначения' },
        ...members
          .filter(m => m.id !== pendingRemoval.id && m.role !== 'viewer')
          .map(m => ({ value: m.id, label: `${m.name} (${labels[m.role]})` })),
      ]
    : []

  return <TeamLayout>
    <header className="rs-pagehead">
      <div className="tm-head-row">
        <div>
          <p className="rs-eyebrow">Реплика / Команда</p>
          <h1>{account.team.name}</h1>
        </div>
        {isOwner && !renaming && (
          <Button type="button" variant="secondary" size="sm" onClick={() => { setRenameErr(''); setRenaming(true) }}>
            Переименовать команду
          </Button>
        )}
      </div>
    </header>

    {isOwner && renaming && (
      <Panel>
        <h2>Название команды</h2>
        <form className="tm-rename-form" noValidate onSubmit={saveTeamName}>
          <TextField
            label="Новое название"
            name="teamName"
            value={teamNameInput}
            onChange={e => { setTeamNameInput(e.target.value); setRenameErr('') }}
            maxLength={150}
            required
          />
          <Button type="submit" loading={busy}>Сохранить</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => { setRenaming(false); setTeamNameInput(account.team.name) }}>
            Отмена
          </Button>
        </form>
        {renameErr && <p role="alert">{renameErr}</p>}
      </Panel>
    )}

    {isOwner && (
      <Panel>
        <h2>Пригласить участника</h2>
        <form className="tm-invite-form" noValidate onSubmit={invite}>
          <TextField label="Email приглашённого (необязательно)" name="email" type="email" maxLength={254} />
          <Select label="Роль в команде" options={options} value={role} onChange={setRole} />
          <Button type="submit" disabled={busy}>Создать приглашение</Button>
        </form>
        {url && <div className="tm-link-box">
          <TextField label="Ссылка на приглашение" readOnly value={url} onFocus={e => e.currentTarget.select()} />
          <div className="tm-link-actions">
            <Button variant="secondary" onClick={() => void copyText(url, setCopied)}>Скопировать ссылку</Button>
            {copied && <p role="status">{copied}</p>}
          </div>
        </div>}
        {error && <p role="alert">{error}</p>}

        {invites && invites.length > 0 && (
          <div className="tm-invites-section">
            <h3>Приглашения ({invites.length})</h3>
            <div className="tm-invite-list">
              {invites.map(item => {
                const knownHref = sessionInviteUrls[item.id]
                return (
                  <div key={item.id} className="tm-invite-row">
                    <div className="tm-invite-info">
                      <div className="tm-invite-primary">
                        <strong>{item.email ?? 'По ссылке (любой email)'}</strong>
                        <span>· {labels[item.role]}</span>
                        <span className="tm-status-badge" data-status={item.status}>
                          {inviteStatusLabels[item.status]}
                        </span>
                      </div>
                      <span className="tm-invite-sub">
                        Создано {formatShortDate(item.createdAt)} · действует до {formatShortDate(item.expiresAt)}
                      </span>
                    </div>
                    <div className="tm-invite-actions">
                      {knownHref && item.status === 'active' && (
                        <Button type="button" variant="secondary" size="sm" onClick={() => void copyText(knownHref, setCopied)}>
                          Скопировать
                        </Button>
                      )}
                      {item.status !== 'used' && (
                        <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => handleReissueInvite(item.id)}>
                          Перевыпустить
                        </Button>
                      )}
                      {item.status === 'active' && (
                        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => handleRevokeInvite(item.id)}>
                          Отозвать
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </Panel>
    )}

    <Panel>
      <h2>Участники</h2>
      {!isOwner && (
        <p className="tm-readonly-note">
          Состав команды доступен для просмотра. Приглашать участников и управлять ролями может владелец команды.
        </p>
      )}
      {members ? (
        <MembersBody $animate={!hadInitialMembers}>
          {members.map(member => (
            <article key={member.id} className="tm-member-row">
              <div>
                <div className="tm-member-meta">
                  <strong>{member.name}</strong>
                  {(member.openTaskCount ?? 0) > 0 && (
                    <span className="tm-task-pill">{pluralTasks(member.openTaskCount!)}</span>
                  )}
                </div>
                {member.email && <span>{member.email}</span>}
              </div>
              {!isOwner || member.id === account.user.id ? (
                <>
                  <p>{labels[member.role]}{member.id === account.user.id ? ' · Вы' : ''}</p>
                  {isOwner && member.id === account.user.id && (
                    <div className="tm-member-actions">
                      <Button type="button" variant="secondary" size="sm" disabled={busy}
                        onClick={() => handleIssuePasswordReset(member)}>
                        Ссылка для смены пароля
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <Select
                    aria-label={`Роль: ${member.name}`}
                    disabled={busy}
                    options={options}
                    value={member.role}
                    onChange={next => update(member, next)}
                  />
                  <div className="tm-member-actions">
                    <Button variant="danger" disabled={busy} onClick={() => openRemoval(member)}>Удалить</Button>
                  </div>
                </>
              )}
            </article>
          ))}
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

    <Panel aria-labelledby="tm-plan-title">
      <div className="tm-plan-head">
        <h2 id="tm-plan-title">Тариф и лимиты</h2>
        <span className="tm-plan-badge" data-plan={billing.plan}>
          {billing.plan === 'team' ? 'Тариф Team' : 'Тариф Free'}
        </span>
      </div>
      <div className="tm-plan-usage">
        <p className="tm-plan-quota">
          Использовано авторазборов в этом месяце: <strong>{billing.monthlyRunsUsed}</strong> из {billing.monthlyRunsLimit}
        </p>
        <ProgressBar
          label="Квота авторазборов"
          value={billing.monthlyRunsUsed}
          max={Math.max(1, billing.monthlyRunsLimit)}
          valueText={`${billing.monthlyRunsUsed} из ${billing.monthlyRunsLimit}`}
          height={12}
          tone="auto"
        />
      </div>
      <div className="tm-plan-cards" role="group" aria-label="Выбор тарифа команды">
        {(
          [
            {
              id: 'free' as const,
              name: 'Free',
              price: '0 ₽',
              desc: '3 авторазбора текста в месяц и сводка по одной выбранной встрече.',
            },
            {
              id: 'team' as const,
              name: 'Team',
              price: '1 490 ₽ / мес',
              desc: '30 авторазборов текста в месяц и общая сводка по всем встречам команды.',
            },
          ] as const
        ).map(tier => {
          const active = billing.plan === tier.id
          return (
            <div key={tier.id} className="tm-plan-card" data-active={active ? 'true' : undefined}>
              <div className="tm-plan-card-head">
                <strong>{tier.name}</strong>
                <span className="tm-plan-price">{tier.price}</span>
              </div>
              <p className="tm-plan-desc">{tier.desc}</p>
              {isOwner && (
                <div className="tm-plan-action">
                  <Button
                    type="button"
                    size="sm"
                    variant={active ? 'secondary' : 'primary'}
                    aria-pressed={active}
                    disabled={active || planBusy}
                    loading={planBusy && !active}
                    onClick={() => void changePlan(tier.id)}
                  >
                    {active ? 'Текущий тариф' : `Переключить на ${tier.name}`}
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {!isOwner && (
        <p className="tm-readonly-note">Изменять тариф может только владелец команды.</p>
      )}
      {planStatus && <p className="tm-dialog-ok" role="status">{planStatus}</p>}
      {planError && <p className="tm-dialog-err" role="alert">{planError}</p>}
    </Panel>

    {pendingRemoval && (
      <Dialog
        open
        role="alertdialog"
        onClose={() => setPendingRemoval(null)}
        title={`Удалить участника «${pendingRemoval.name}» из команды?`}
        footer={
          <>
            <Button data-autofocus variant="secondary" onClick={() => setPendingRemoval(null)}>Отмена</Button>
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                const target = pendingRemoval
                const nextAssignee = reassignTo || undefined
                setPendingRemoval(null)
                update(target, undefined, nextAssignee)
              }}
            >
              Удалить
            </Button>
          </>
        }
      >
        {(pendingRemoval.openTaskCount ?? 0) > 0 ? (
          <DialogStack>
            <p className="tm-dialog-warn">
              У участника {pluralTasks(pendingRemoval.openTaskCount!)}. Вы можете сразу переназначить их другому участнику команды.
            </p>
            {reassignOptions.length > 1 && (
              <Select
                label="Переназначить открытые поручения"
                options={reassignOptions}
                value={reassignTo}
                onChange={setReassignTo}
              />
            )}
          </DialogStack>
        ) : null}
      </Dialog>
    )}

    {resetDialog && (
      <Dialog
        open
        onClose={() => setResetDialog(null)}
        title={`Сброс пароля: ${resetDialog.userName}`}
        description={`Одноразовая ссылка для ${resetDialog.email}. Действует 1 час.`}
        width={520}
        footer={<Button variant="secondary" onClick={() => setResetDialog(null)}>Готово</Button>}
      >
        <DialogStack>
          <p className="tm-dialog-note">
            Никому не передавайте эту ссылку. После установки нового пароля все прежние сессии будут завершены.
          </p>
          <TextField
            label="Ссылка для сброса пароля"
            readOnly
            value={resetDialog.url}
            onFocus={e => e.currentTarget.select()}
          />
          <div className="tm-link-actions">
            <Button type="button" variant="secondary" onClick={() => void copyText(resetDialog.url, setResetCopied)}>
              Скопировать ссылку
            </Button>
            {resetCopied && <p className="tm-dialog-ok" role="status">{resetCopied}</p>}
          </div>
        </DialogStack>
      </Dialog>
    )}
  </TeamLayout>
}
