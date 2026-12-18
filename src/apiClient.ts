import { AgendaConflict } from './agendaConflict'
import type { Agenda } from './agendaModel'
import { getEffectiveApiBaseUrl, resolveApiBaseUrl } from './releaseRuntime'

export type MeetingSummary = {
  sourceRevisionId?: string
  id: string
  runId: string
  title: string
  meetingDate: string
  timeZone: string
  participants: string[]
  mode: 'live' | 'manual'
  phase: string
  segmentCount: number
  actionCount: number
  publishedCount: number
  questionCount: number
}

export type TaskActivityItem = {
  at: string
  actor: string
  type: string
  detail?: string
}

export type ExternalRef = {
  provider?: string | null
  key?: string | null
  url?: string | null
}

export type TaskItem = {
  id: string
  meetingId: string
  meetingTitle?: string
  runId?: string
  title: string
  assignee?: string | null
  assigneeUserId?: string | null
  proposedBy?: string
  dueDate?: string | null
  quote?: string | null
  notes?: string | null
  rejectionReason?: string | null
  archived?: boolean
  externalRef?: ExternalRef | null
  activity?: TaskActivityItem[]
  status: 'todo' | 'in_progress' | 'done'
  assignmentState?: 'pending' | 'accepted' | 'rejected'
  revision: number
  source?: { meetingId: string; segmentId: string } | null
}

export type QuestionItem = {
  id: string
  meetingId: string
  meetingTitle?: string
  runId?: string
  text: string
  quote?: string
  status: 'open' | 'closed'
  answer?: string | null
  closedAt?: string | null
  closedBy?: string | null
  revision: number
  source?: { meetingId: string; segmentId: string } | null
}

export type FollowupDigestBullet = {
  text: string
  ref?: { kind: 'task' | 'question'; id: string; meetingId: string } | null
}

export type FollowupDigestPayload = {
  scopeTitle: string
  asOfDate: string
  headline: string
  highlights: FollowupDigestBullet[]
  risks: FollowupDigestBullet[]
  nextSteps: FollowupDigestBullet[]
  shareText: string
  mode: 'live' | 'manual' | 'fallback'
  fallbackReason?: string
  savedAt?: string
  agentMeta?: AgendaSuggestAgentMeta
}

export type SourceListItem = Omit<MeetingSummary, 'runId' | 'mode'> & {
  runId: string | null
  mode: MeetingSummary['mode'] | null
}

export type SourceDecision = {
  id: string
  text: string
  segmentId: string
}

export type SegmentLinkCounts = {
  tasks: number
  questions: number
  decisions: number
}

export type SourceSearchResult = {
  meetingId: string
  meetingTitle: string
  meetingDate: string
  segmentId: string
  speaker?: string | null
  text: string
  startMs?: number | null
  endMs?: number | null
}

export type SourcePayload = {
  meeting: {
    id: string
    runId: string | null
    title: string
    meetingDate: string
    timeZone: string
    sourceRevisionId?: string
    participants: string[]
    mode: string | null
  }
  segmentId: string | null
  segments: { id: string; text: string; speaker?: string | null; startMs?: number | null; endMs?: number | null }[]
  linkedTasks: TaskItem[]
  linkedQuestions: QuestionItem[]
  linkedDecisions?: SourceDecision[]
  segmentLinks?: Record<string, SegmentLinkCounts>
}

export type AgendaSuggestRef = {
  kind: 'task' | 'question'
  id: string
  meetingId: string
}

export type AgendaSuggestCommand = {
  budgetMinutes: number
  date: string
  title?: string
  mode: 'live' | 'manual'
  excludeRefs?: AgendaSuggestRef[]
}

export type AgendaSuggestedItem = {
  title: string
  lead: string
  minutes: number
  ref: AgendaSuggestRef | null
  reason: string
}

export type AgendaSuggestAgentMeta = {
  model?: string
  attempts: number
  repairs: number
  durationMs: number
  tokens?: { prompt: number; completion: number; total: number }
}

export type AgendaSuggestion = {
  title: string
  items: AgendaSuggestedItem[]
  mode: 'live' | 'manual' | 'fallback'
  fallbackReason?: string
  agentMeta?: AgendaSuggestAgentMeta
}

export type SyncEntity = 'run' | 'task' | 'question' | 'agenda'

const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('replica-sync-v1')
;(channel as { unref?: () => void } | undefined)?.unref?.()
const listeners = new Map<SyncEntity, Set<() => void>>()

function emitLocal(entity: SyncEntity) {
  listeners.get(entity)?.forEach((fn) => fn())
}

channel?.addEventListener('message', (event: MessageEvent<{ entity?: SyncEntity }>) => {
  if (event.data?.entity) emitLocal(event.data.entity)
})

export function notifyEntity(entity: SyncEntity) {
  emitLocal(entity)
  channel?.postMessage({ entity })
}

export function subscribeEntity(entity: SyncEntity, fn: () => void) {
  let set = listeners.get(entity)
  if (!set) {
    set = new Set()
    listeners.set(entity, set)
  }
  set.add(fn)
  return () => {
    set?.delete(fn)
  }
}

export const SESSION_TOKEN_KEY = 'replica.session.token.v1'

export const roles = ['owner', 'lead', 'member', 'viewer'] as const
export type Role = typeof roles[number]
export type TeamPlan = 'free' | 'team'
export type TeamBilling = {
  plan: TeamPlan
  monthlyRunsUsed: number
  monthlyRunsLimit: number
}
export type User = { id: string; name: string; email: string }
export type TeamMembership = { id: string; name: string; role: Role }
export type Identity = {
  mode: 'team'
  user: User
  team: {
    id: string
    name: string
    plan?: TeamPlan
    monthlyRunsUsed?: number
    monthlyRunsLimit?: number
  }
  role: Role
  permissions: string[]
  teams?: TeamMembership[]
}
export type InviteStatus = 'active' | 'used' | 'expired' | 'revoked'
export type TeamInvite = {
  id: string
  role: Role
  email: string | null
  status: InviteStatus
  createdAt: string
  expiresAt: string
  usedAt: string | null
  revokedAt: string | null
  createdByName?: string | null
}
export type CreatedInvite = {
  id?: string
  token: string
  inviteUrl?: string
  role?: Role
  email?: string | null
  status?: InviteStatus
  createdAt?: string
  expiresAt?: string
  invites?: TeamInvite[]
}
export type PasswordResetLink = {
  id: string
  token: string
  resetUrl: string
  email: string
  userName: string
  expiresAt: string
}

let teamMode = false
let signedOut = false
const unauthorized = new Set<() => void>()
export function subscribeUnauthorized(listener: () => void) {
  unauthorized.add(listener)
  return () => { unauthorized.delete(listener) }
}

function identity(data: Identity): Identity {
  const { mode, user, team, role, permissions, teams } = data
  if (mode !== 'team' || !roles.includes(role) ||
      ![user?.id, user?.name, user?.email, team?.id, team?.name].every(v => typeof v === 'string' && v) ||
      !Array.isArray(permissions) || !permissions.every(p => typeof p === 'string')) {
    throw new Error('Не удалось определить права пользователя.')
  }
  const normalizedTeams: TeamMembership[] | undefined = Array.isArray(teams)
    ? teams.filter(
        (item): item is TeamMembership =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          Boolean(item.id) &&
          typeof item.name === 'string' &&
          Boolean(item.name) &&
          roles.includes(item.role),
      )
    : undefined
  const normalizedTeam: Identity['team'] = {
    id: team.id,
    name: team.name,
    ...(team.plan === 'free' || team.plan === 'team' ? { plan: team.plan } : {}),
    ...(typeof team.monthlyRunsUsed === 'number' ? { monthlyRunsUsed: team.monthlyRunsUsed } : {}),
    ...(typeof team.monthlyRunsLimit === 'number' ? { monthlyRunsLimit: team.monthlyRunsLimit } : {}),
  }
  return {
    mode,
    user,
    team: normalizedTeam,
    role,
    permissions,
    ...(normalizedTeams && normalizedTeams.length ? { teams: normalizedTeams } : {}),
  }
}

export async function getIdentity(enabled: boolean, apiBaseUrl?: string): Promise<Identity | null> {
  await ensureSession(apiBaseUrl)
  if (teamMode && signedOut) {
    throw Object.assign(new Error('Войдите в Реплику.'), { status: 401 })
  }
  if (!teamMode && !enabled) return null
  const data = await apiJson<Identity | { mode: 'legacy' }>('/auth/me', undefined, { apiBaseUrl })
  teamMode = data.mode === 'team'
  return data.mode === 'legacy' ? null : identity(data)
}

export async function signIn(
  path: '/auth/login' | '/auth/register' | `/invites/${string}/accept` | `/auth/reset-password/${string}`,
  body: object,
  apiBaseUrl?: string,
) {
  const data = await apiJson<Identity & { sessionToken?: string }>(path, body, { apiBaseUrl })
  const account = identity(data)
  signedOut = false
  teamMode = true
  writeSessionToken(typeof data.sessionToken === 'string' ? data.sessionToken : null)
  return account
}

export async function switchTeam(teamId: string, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity & { sessionToken?: string }>('/auth/switch-team', { teamId }, { apiBaseUrl })
  const account = identity(data)
  signedOut = false
  teamMode = true
  if (typeof data.sessionToken === 'string') writeSessionToken(data.sessionToken)
  return account
}

export async function createTeam(name: string, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity & { sessionToken?: string }>('/teams', { name }, { apiBaseUrl })
  const account = identity(data)
  signedOut = false
  teamMode = true
  if (typeof data.sessionToken === 'string') writeSessionToken(data.sessionToken)
  return account
}

export async function updateProfile(
  name: string,
  apiBaseUrl?: string,
): Promise<{ account: Identity; syncedTasks: number }> {
  const data = await apiJson<Identity & { syncedTasks?: number }>('/auth/profile', { name }, { apiBaseUrl, method: 'PATCH' })
  const account = identity(data)
  const syncedTasks = typeof data.syncedTasks === 'number' ? data.syncedTasks : 0
  if (syncedTasks > 0) notifyEntity('task')
  return { account, syncedTasks }
}

export async function renameTeam(name: string, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity>('/team', { name }, { apiBaseUrl, method: 'PATCH' })
  return identity(data)
}

export async function getTeamBilling(apiBaseUrl?: string): Promise<TeamBilling | null> {
  try {
    const data = await apiJson<Partial<TeamBilling>>('/team/billing', undefined, { apiBaseUrl })
    if (
      (data?.plan === 'free' || data?.plan === 'team') &&
      typeof data.monthlyRunsUsed === 'number' &&
      typeof data.monthlyRunsLimit === 'number'
    ) {
      return {
        plan: data.plan,
        monthlyRunsUsed: data.monthlyRunsUsed,
        monthlyRunsLimit: data.monthlyRunsLimit,
      }
    }
    return null
  } catch {
    return null
  }
}

export async function updateTeamPlan(plan: TeamPlan, apiBaseUrl?: string): Promise<Identity> {
  const data = await apiJson<Identity>('/team/plan', { plan }, { apiBaseUrl, method: 'PATCH' })
  return identity(data)
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
  apiBaseUrl?: string,
): Promise<Identity> {
  const data = await apiJson<Identity & { sessionToken?: string }>(
    '/auth/password',
    { currentPassword, newPassword },
    { apiBaseUrl },
  )
  const account = identity(data)
  if (typeof data.sessionToken === 'string') writeSessionToken(data.sessionToken)
  return account
}

let sessionPromise: Promise<void> | null = null
let sessionBase: string | null = null
let memorySessionToken: string | null = null

function normalizeApiBase(apiBaseUrl?: string): string {
  const base = (apiBaseUrl ?? (typeof getEffectiveApiBaseUrl === 'function' ? getEffectiveApiBaseUrl() : resolveApiBaseUrl())).trim()
  return base.replace(/\/+$/, '') || '/api'
}

function isCrossOriginBase(baseUrl: string): boolean {
  if (!/^https?:\/\//i.test(baseUrl)) return false
  if (typeof window === 'undefined' || !window.location?.origin) return true
  try {
    return new URL(baseUrl).origin !== window.location.origin
  } catch {
    return true
  }
}

export function readSessionToken(): string | null {
  if (memorySessionToken) return memorySessionToken
  try {
    if (typeof sessionStorage !== 'undefined') {
      const stored = sessionStorage.getItem(SESSION_TOKEN_KEY)
      if (stored) {
        memorySessionToken = stored
        return stored
      }
    }
  } catch {
    /* ignore storage restrictions */
  }
  return null
}

function writeSessionToken(token: string | null) {
  memorySessionToken = token
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (token) sessionStorage.setItem(SESSION_TOKEN_KEY, token)
      else sessionStorage.removeItem(SESSION_TOKEN_KEY)
    }
  } catch {
    /* ignore storage restrictions */
  }
}

// Keep team mode while the login form is visible. Concurrent 401s must never
// fall back to the legacy anonymous retry after the first request expires.
export function expireTeamSession() {
  signedOut = true
  writeSessionToken(null)
  teamMode = true
}

export function clearSession() {
  signedOut = false
  sessionPromise = null
  teamMode = false
  sessionBase = null
  writeSessionToken(null)
}

function samePersonName(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = typeof a === 'string' ? a.trim().toLocaleLowerCase('ru') : ''
  const right = typeof b === 'string' ? b.trim().toLocaleLowerCase('ru') : ''
  return Boolean(left) && left === right
}

function isIdempotentRequest(body?: object, method?: string): boolean {
  if (!body && (!method || method === 'GET')) return true
  if ((!method || method === 'POST') && body && typeof (body as { requestId?: unknown }).requestId === 'string') {
    return (body as { requestId: string }).requestId.trim().length > 0
  }
  return false
}

async function fetchOrTranslate(url: string, init: RequestInit, retryOnce = false): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, init)
    } catch (error) {
      if (error instanceof TypeError) {
        if (retryOnce && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 250))
          continue
        }
        throw new Error('Нет связи с сервером. Проверьте подключение и повторите.', { cause: error })
      }
      if (
        (error instanceof Error || (typeof DOMException !== 'undefined' && error instanceof DOMException)) &&
        error.name === 'TimeoutError'
      ) {
        throw new Error('Сервер не ответил вовремя. Повторите попытку.', { cause: error })
      }
      throw error
    }
  }
}

export function ensureSession(apiBaseUrl?: string): Promise<void> {
  const base = normalizeApiBase(apiBaseUrl)
  if (sessionPromise && sessionBase !== base) {
    sessionPromise = null
  }
  if (!sessionPromise) {
    sessionBase = base
    const crossOrigin = isCrossOriginBase(base)
    const token = readSessionToken()
    const init: RequestInit = {
      credentials: crossOrigin ? 'include' : 'same-origin',
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    }
    if (token) {
      init.headers = { 'X-Replica-Session': token }
    }
    sessionPromise = fetchOrTranslate(`${base}/session`, init, true)
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as { sessionToken?: unknown; mode?: string; authenticated?: boolean } | null
        if (!res.ok) throw new Error('Не удалось открыть сессию.')
        teamMode = data?.mode === 'team'
        signedOut = teamMode && data?.authenticated === false
        if (typeof data?.sessionToken === 'string' && data.sessionToken.trim()) {
          writeSessionToken(data.sessionToken.trim())
        }
      })
      .catch((err) => {
        sessionPromise = null
        throw err
      })
  }
  return sessionPromise
}

export async function apiFetch(
  path: string,
  body?: object,
  options?: { apiBaseUrl?: string; method?: 'PATCH' | 'DELETE'; headers?: Record<string, string> },
): Promise<Response> {
  const base = normalizeApiBase(options?.apiBaseUrl)
  const crossOrigin = isCrossOriginBase(base)

  const credentialsRequest = path.startsWith('/auth/') || path.startsWith('/invites/')
  let sentToken: string | null = null
  const perform = async (): Promise<Response> => {
    await ensureSession(base)
    const headers: Record<string, string> = { ...(options?.headers ?? {}) }
    const token = readSessionToken()
    sentToken = token
    if (token) headers['X-Replica-Session'] = token
    const init: RequestInit = {
      credentials: crossOrigin ? 'include' : 'same-origin',
      cache: 'no-store',
    }
    if (credentialsRequest || path.startsWith('/team/')) init.signal = AbortSignal.timeout(20000)
    if (options?.method) init.method = options.method
    if (body !== undefined) {
      init.method ??= 'POST'
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
    if (Object.keys(headers).length) {
      init.headers = headers
    }
    return fetchOrTranslate(base + path, init, isIdempotentRequest(body, options?.method))
  }

  let response = await perform()
  if (response.status === 401 && !credentialsRequest && teamMode && sentToken === readSessionToken()) {
    expireTeamSession()
    unauthorized.forEach(listener => listener())
  } else if (response.status === 401 && !credentialsRequest && !teamMode) {
    await response.text().catch(() => '')
    clearSession()
    response = await perform()
  }
  return response
}

export async function apiJson<T>(
  path: string,
  body?: object,
  options?: { apiBaseUrl?: string; method?: 'PATCH' | 'DELETE' },
): Promise<T> {
  const response = await apiFetch(path, body, options)
  const payload = await response.json().catch(() => null)
  if (!response.ok || payload === null) {
    const detail = typeof payload?.detail === 'string' ? payload.detail : `Ошибка запроса (${response.status}).`
    const error = new Error(detail) as Error & { status?: number; code?: string }
    error.status = response.status
    if (typeof payload?.code === 'string') error.code = payload.code
    throw error
  }
  return payload as T
}

export const newRequestId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

export function createApiServices(getActor: () => string, apiBaseUrl?: string) {
  const request = <T,>(path: string, body?: object) =>
    apiBaseUrl ? apiJson<T>(path, body, { apiBaseUrl }) : apiJson<T>(path, body)

  return {
    async listMeetings(): Promise<MeetingSummary[]> {
      const data = await request<{ meetings: MeetingSummary[] }>('/runs')
      return data.meetings
    },
    async listSourceMeetings(): Promise<SourceListItem[]> {
      type ImportedSummary = Pick<MeetingSummary, 'id' | 'title' | 'meetingDate' | 'segmentCount'> &
        { sourceRevisionId: string } & Partial<Pick<MeetingSummary, 'timeZone' | 'participants'>>
      const [runs, imports] = await Promise.all([
        request<{ meetings: MeetingSummary[] }>('/runs'),
        request<{ meetings: ImportedSummary[] }>('/meetings'),
      ])
      const byId = new Map<string, SourceListItem>()
      for (const run of runs.meetings) {
        if (!byId.has(run.id)) byId.set(run.id, run)
      }
      for (const meeting of imports.meetings) {
        const run = runs.meetings.find(item => item.id === meeting.id && item.sourceRevisionId === meeting.sourceRevisionId)
        byId.set(meeting.id, {
          runId: null, mode: null, participants: [], timeZone: '', actionCount: 0,
          publishedCount: 0, questionCount: 0, phase: '', ...run, ...meeting,
        })
      }
      return [...byId.values()].sort((a, b) => b.meetingDate.localeCompare(a.meetingDate))
    },
    async listTasks(filters?: { meetingId?: string; assignee?: string }): Promise<TaskItem[]> {
      const data = await request<{ tasks: TaskItem[] }>('/tasks')
      return data.tasks.filter(
        (task) =>
          (!filters?.meetingId || task.meetingId === filters.meetingId) &&
          (!filters?.assignee || samePersonName(task.assignee, filters.assignee)),
      )
    },
    async getTask(taskId: string): Promise<TaskItem | null> {
      try {
        return await request<TaskItem>('/tasks/' + encodeURIComponent(taskId))
      } catch (error) {
        if ((error as { status?: number })?.status === 404) return null
        throw error
      }
    },
    async createTask(command: {
      requestId: string
      title: string
      assignee?: string | null
      assigneeUserId?: string | null
      dueDate?: string | null
      notes?: string | null
      meetingId?: string | null
      meetingTitle?: string | null
      segmentId?: string | null
      quote?: string | null
      externalRef?: ExternalRef | null
    }): Promise<TaskItem> {
      const created = await request<TaskItem>('/tasks', {
        ...command,
        actor: getActor(),
      })
      notifyEntity('task')
      return created
    },
    async updateTask(command: {
      taskId: string
      expectedRevision: number
      requestId: string
      patch: {
        assignmentState?: 'accepted' | 'rejected'
        rejectionReason?: string | null
        status?: 'todo' | 'in_progress' | 'done'
        assigneeUserId?: string
        title?: string
        dueDate?: string | null
        notes?: string | null
        archived?: boolean
        externalRef?: ExternalRef | null
      }
    }): Promise<TaskItem> {
      const updated = await request<TaskItem>('/tasks/' + encodeURIComponent(command.taskId), {
        requestId: command.requestId,
        expectedRevision: command.expectedRevision,
        actor: getActor(),
        patch: command.patch,
      })
      notifyEntity('task')
      return updated
    },
    async listQuestions(): Promise<QuestionItem[]> {
      const data = await request<{ questions: QuestionItem[] }>('/questions')
      return data.questions
    },
    async setQuestionStatus(command: {
      questionId: string
      expectedRevision: number
      requestId: string
      status: 'open' | 'closed'
      answer?: string
    }): Promise<QuestionItem> {
      const updated = await request<QuestionItem>(
        '/questions/' + encodeURIComponent(command.questionId),
        {
          requestId: command.requestId,
          expectedRevision: command.expectedRevision,
          status: command.status,
          ...(command.answer !== undefined ? { answer: command.answer } : {}),
        },
      )
      notifyEntity('question')
      return updated
    },
    async getLatestDigest(meetingId?: string | null): Promise<FollowupDigestPayload | null> {
      try {
        const query = meetingId ? '?' + new URLSearchParams({ meetingId }).toString() : ''
        const data = await request<{ digest?: FollowupDigestPayload | null }>('/followup/digest/latest' + query)
        return data?.digest ?? null
      } catch (error) {
        if ((error as { status?: number })?.status === 404) return null
        throw error
      }
    },
    async createQuestion(command: {
      requestId: string
      meetingId: string
      meetingTitle?: string
      segmentId?: string
      quote?: string
      text: string
    }): Promise<QuestionItem> {
      const created = await request<QuestionItem>('/questions', command)
      notifyEntity('question')
      return created
    },
    async searchSources(query: string): Promise<SourceSearchResult[]> {
      const trimmed = query.trim()
      if (!trimmed) return []
      const data = await request<{ results: SourceSearchResult[] }>(
        '/sources/search?' + new URLSearchParams({ q: trimmed }).toString(),
      )
      return Array.isArray(data.results) ? data.results : []
    },
    async getSource(meetingId: string, segmentId?: string | null): Promise<SourcePayload> {
      const base = '/sources/' + encodeURIComponent(meetingId)
      const path = segmentId ? `${base}/segments/${encodeURIComponent(segmentId)}` : base
      return request<SourcePayload>(path)
    },
    async listAgendas(): Promise<Agenda[]> {
      const data = await request<{ agendas: Agenda[] }>('/agendas')
      return data.agendas
    },
    async getAgenda(id: string): Promise<Agenda | undefined> {
      try {
        return await request<Agenda>('/agendas/' + encodeURIComponent(id))
      } catch (error) {
        if ((error as { status?: number })?.status === 404) return undefined
        throw error
      }
    },
    async suggestAgenda(command: AgendaSuggestCommand): Promise<AgendaSuggestion> {
      return request<AgendaSuggestion>('/agendas/suggest', {
        budgetMinutes: command.budgetMinutes,
        date: command.date,
        ...(command.title !== undefined ? { title: command.title } : {}),
        mode: command.mode,
        excludeRefs: command.excludeRefs ?? [],
      })
    },
    async saveAgenda(draft: Agenda, expectedRevision: number): Promise<Agenda> {
      try {
        const saved = await request<Agenda>('/agendas', {
          requestId: newRequestId(),
          expectedRevision,
          id: draft.id,
          teamId: draft.teamId || 'demo',
          title: draft.title,
          date: draft.date,
          budgetMinutes: draft.budgetMinutes,
          items: draft.items,
        })
        notifyEntity('agenda')
        return saved
      } catch (error) {
        if ((error as { status?: number })?.status === 409) {
          throw new AgendaConflict((error as Error).message)
        }
        throw error
      }
    },
    async patchAgenda(id: string, patch: { archived?: boolean }): Promise<Agenda> {
      const updated = await apiJson<Agenda>(
        '/agendas/' + encodeURIComponent(id),
        patch,
        { apiBaseUrl, method: 'PATCH' },
      )
      notifyEntity('agenda')
      return updated
    },
    async deleteAgenda(id: string): Promise<void> {
      await apiJson<{ deleted?: boolean }>(
        '/agendas/' + encodeURIComponent(id),
        undefined,
        { apiBaseUrl, method: 'DELETE' },
      )
      notifyEntity('agenda')
    },
    async seedDemo(): Promise<void> {
      await request('/demo/seed', {})
      notifyEntity('run')
      notifyEntity('task')
      notifyEntity('question')
      notifyEntity('agenda')
    },
    subscribe: subscribeEntity,
    notify: notifyEntity,
  }
}

export type ApiServices = ReturnType<typeof createApiServices>
