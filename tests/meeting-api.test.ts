import type { SavedMeeting } from '../src/meetingStorage'
import type { RunProgressEvent } from '../src/meetingApi'

function loadApiClient(browser: {window?: unknown; sessionStorage?: unknown} = {}) {
  Object.assign(globalThis, browser)
  return jest.requireActual<typeof import('../src/apiClient')>('../src/apiClient')
}

const row: SavedMeeting = { id: 'm1', revision: 1, sourceRevisionId: 'r1', title: 'Пилот', meetingDate: '2026-12-12',
  timeZone: 'Europe/Moscow', participants: ['Анна'], createdAt: '2026-12-12', updatedAt: '2026-12-12',
  transcript: { original: 'Анна: Готово', words: [], segments: [{ id: 'r1:s1', ordinal: 0, rawText: 'Анна: Готово',
    speakerId: 'Анна', startMs: null, endMs: null }], sourceKind: 'text', schemaVersion: 1, normalizerVersion: 1, timingOrigin: null } }
const { title, meetingDate, timeZone, participants, transcript } = row
const input = { title, meetingDate, timeZone, participants, transcript }
const summary = { id: row.id, sourceRevisionId: row.sourceRevisionId, title, meetingDate, updatedAt: row.updatedAt, segmentCount: 1 }
let api: typeof import('../src/meetingApi')
const request = jest.fn<Promise<Response>, [string, RequestInit & { body?: string }]>()
const oldFetch = global.fetch
beforeEach(() => {
  jest.resetModules()
  Object.defineProperty(globalThis, 'BroadcastChannel', { configurable: true, value: undefined })
  global.fetch = request.mockReset().mockResolvedValueOnce(Response.json({ ok: true })) as typeof fetch
  api = jest.requireActual('../src/meetingApi')
})
afterEach(() => {
  global.fetch = oldFetch
  Reflect.deleteProperty(globalThis, 'window')
  Reflect.deleteProperty(globalThis, 'sessionStorage')
})

test('reads lightweight list and the requested immutable revision', async () => {
  request.mockResolvedValueOnce(Response.json({ meetings: [summary] })).mockResolvedValueOnce(Response.json(row))
  expect(await api.sharedMeetings.list()).toEqual([summary])
  expect(await api.sharedMeetings.get('m1', 'r1')).toEqual(row)
  expect(request.mock.calls.map(([url]) => url)).toEqual(['/api/session', '/api/meetings', '/api/meetings/m1?sourceRevisionId=r1'])
})

test('retries the same update with the expected version and same receipt key', async () => {
  request.mockResolvedValueOnce(Response.json({ detail: 'Перегрузка' }, {status: 500}))
    .mockResolvedValueOnce(Response.json(row))
  await expect(api.sharedMeetings.save(input, 'receipt', 'm1', 1)).rejects.toThrow('Перегрузка')
  expect(await api.sharedMeetings.save(input, 'receipt', 'm1', 1)).toEqual(row)
  for (const [, init] of request.mock.calls.slice(1)) {
    expect(JSON.parse(String(init.body))).toEqual({ ...input, requestId: 'receipt', meetingId: 'm1', expectedRevision: 1 })
    expect(init.credentials).toBe('same-origin')
  }
})

test.each([400, 409, 422, 500])('surfaces server %s', async (status) => {
  request.mockResolvedValueOnce(Response.json({detail: 'Обновите данные встречи'}, {status}))
  await expect(api.sharedMeetings.save(input, 'k')).rejects.toThrow('Обновите данные встречи')
})

test('propagates network timeout without local persistence', async () => {
  request.mockRejectedValueOnce(new Error('timeout'))
  await expect(api.sharedMeetings.save(input, 'k')).rejects.toThrow('timeout')
})

test('refuses another returned revision and malformed lists', async () => {
  request.mockResolvedValueOnce(Response.json(row)).mockResolvedValueOnce(Response.json({meetings: [{}]}))
  await expect(api.sharedMeetings.get('m1', 'r2')).rejects.toThrow()
  await expect(api.sharedMeetings.list()).rejects.toThrow()
})

test('launches F2 using the canonical meeting, source revision and protocol route', async () => {
  request.mockResolvedValueOnce(Response.json({ runId: 'the-run' }))
  expect(await api.protocolHref(row, 'manual', true)).toEqual('/protocols/the-run')
  expect(JSON.parse(String(request.mock.calls[1][1].body))).toMatchObject({
    meetingId: 'm1', sourceRevisionId: 'r1', requestId: 'import:r1:manual', transcript: row.transcript.original,
  })
})

test('public readers use shared revisions and preserve the reader contract', async () => {
  request.mockResolvedValueOnce(Response.json({ meetings: [summary] })).mockResolvedValueOnce(Response.json(row))
  expect(await api.listMeetings()).toEqual([row])
  request.mockResolvedValueOnce(Response.json(row))
  expect(await api.getSegment(row.id, 'r1:s1')).toMatchObject({ rawText: 'Анна: Готово', sourceRevisionId: 'r1' })
  request.mockResolvedValueOnce(Response.json({detail:'Нет встречи'}, { status: 404 }))
  expect(await api.getSegment('unknown', 'r1:s1')).toBeUndefined()
})

test('source list associates only a protocol of the current revision', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  request.mockResolvedValueOnce(Response.json({ meetings: [{ ...summary, sourceRevisionId: 'old', runId: 'old-run' }] }))
    .mockResolvedValueOnce(Response.json({meetings: [summary]}))
  expect(await client.listSourceMeetings()).toMatchObject([{ id: row.id, runId: null, publishedCount: 0 }])
})

test('BroJS cross-origin uses live VPS API, credentials include, sessionToken header, and 401 single retry', async () => {
  const store = new Map<string, string>()
  const sessionStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k) : null),
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
  }
  const win = { location: { origin: 'https://ift-1.brojs.ru', hostname: 'ift-1.brojs.ru' } }
  request.mockReset()
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'tok-1' }))
    .mockResolvedValueOnce(Response.json({ detail: 'Сессия истекла' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'tok-2' }))
    .mockResolvedValueOnce(Response.json({ meetings: [summary] }))

  loadApiClient({ window: win, sessionStorage })
  const meetingApi = api

  expect(await meetingApi.sharedMeetings.list()).toEqual([summary])
  expect(store.get('replica.session.token.v1')).toBe('tok-2')
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    'https://replica.readmepls.ru/api/session',
    'https://replica.readmepls.ru/api/meetings',
    'https://replica.readmepls.ru/api/session',
    'https://replica.readmepls.ru/api/meetings',
  ])
  expect(request.mock.calls[0][1].credentials).toBe('include')
  expect(request.mock.calls[1][1].credentials).toBe('include')
  expect(request.mock.calls[1][1].headers).toEqual({ 'X-Replica-Session': 'tok-1' })
  expect(request.mock.calls[3][1].headers).toEqual({ 'X-Replica-Session': 'tok-2' })
})

test('401 retry happens at most once and falls back to memory token when sessionStorage throws', async () => {
  const sessionStorage = {
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
    removeItem: () => { throw new Error('blocked') },
  }
  request.mockReset()
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'mem-1' }))
    .mockResolvedValueOnce(Response.json({ detail: 'Unauthorized' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'mem-2' }))
    .mockResolvedValueOnce(Response.json({ detail: 'Still unauthorized' }, { status: 401 }))

  const clientMod = loadApiClient({ sessionStorage })
  await expect(clientMod.apiJson('/runs')).rejects.toThrow('Still unauthorized')
  expect(request).toHaveBeenCalledTimes(4)
  expect(request.mock.calls[1][1].headers).toEqual({ 'X-Replica-Session': 'mem-1' })
  expect(request.mock.calls[3][1].headers).toEqual({ 'X-Replica-Session': 'mem-2' })
})

const me = {
  mode: 'team', role: 'viewer', permissions: ['read'],
  team: { id: 't', name: 'Лес' }, user: { id: 'u', name: 'Анна', email: 'a@example.org' },
}

test('a guest in team mode sees login without requesting a protected resource', async () => {
  const client = loadApiClient()
  request.mockReset().mockResolvedValueOnce(Response.json({ mode: 'team', authenticated: false }))
  await expect(client.getIdentity(false)).rejects.toMatchObject({ status: 401 })
  expect(request).toHaveBeenCalledTimes(1)
  expect(request.mock.calls[0][0]).toBe('/api/session')
})

test('team mode without a flag restores identity and never retries a protected 401 anonymously', async () => {
  const client = loadApiClient()
  const expired = jest.fn()
  client.subscribeUnauthorized(expired)
  request.mockReset()
    .mockResolvedValueOnce(Response.json({ mode: 'team' }))
    .mockResolvedValueOnce(Response.json(me))
    .mockResolvedValueOnce(Response.json({ ...me, sessionToken: 'x'.repeat(64) }))
    .mockResolvedValueOnce(Response.json({ detail: 'Войдите' }, { status: 401 }))
  expect(await client.getIdentity(false)).toEqual(me)
  expect(await client.signIn('/auth/login', { email: me.user.email, password: 'example' })).toEqual(me)
  await expect(client.apiJson('/runs')).rejects.toMatchObject({ status: 401 })
  expect(request.mock.calls.map(([url]) => url)).toEqual(['/api/session', '/api/auth/me', '/api/auth/login', '/api/runs'])
  expect(new Headers(request.mock.calls[3][1].headers).get('X-Replica-Session')).toBe('x'.repeat(64))
  expect(expired).toHaveBeenCalledTimes(1)
  expect(client.readSessionToken()).toBeNull()
})

test('anonymous session skips me and flagged legacy server stays anonymous', async () => {
  const client = loadApiClient()
  expect(await client.getIdentity(false)).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)
  request.mockResolvedValueOnce(Response.json({ mode: 'legacy' }))
  expect(await client.getIdentity(true)).toBeNull()
})

test.each([400, 500])('team login reports HTTP %i', async status => {
  const client = loadApiClient()
  request.mockResolvedValueOnce(Response.json({ detail: 'Ошибка' }, { status }))
  await expect(client.signIn('/auth/login', {})).rejects.toMatchObject({ status })
})

test('team bootstrap propagates timeouts and can be retried', async () => {
  const client = loadApiClient()
  request.mockReset().mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce(Response.json({ ok: true }))
  await expect(client.getIdentity(false)).rejects.toThrow('timeout')
  expect(await client.getIdentity(false)).toBeNull()
})

test('multi-team switch, createTeam, updateProfile, renameTeam, and changePassword rotate session and sync tasks', async () => {
  const client = loadApiClient()
  const taskNotifications = jest.fn()
  const unsub = client.subscribeEntity('task', taskNotifications)
  const token1 = 'a'.repeat(64)
  const token2 = 'b'.repeat(64)
  const token3 = 'c'.repeat(64)
  const teamA = { id: 't1', name: 'Альфа', role: 'owner' }
  const teamB = { id: 't2', name: 'Бета', role: 'owner' }
  const base = {
    mode: 'team',
    user: { id: 'u1', name: 'Ольга', email: 'o@example.org' },
    team: { id: 't2', name: 'Бета' },
    role: 'owner',
    permissions: ['read', 'team:manage'],
    teams: [teamA, teamB],
  }
  request.mockReset()
    .mockResolvedValueOnce(Response.json({ mode: 'team' }))
    .mockResolvedValueOnce(Response.json({ ...base, sessionToken: token1 }))
    .mockResolvedValueOnce(Response.json({ ...base, team: { id: 't1', name: 'Альфа' }, sessionToken: token2 }))
    .mockResolvedValueOnce(Response.json({ ...base, user: { ...base.user, name: 'Ольга Смирнова' }, syncedTasks: 2 }))
    .mockResolvedValueOnce(Response.json({ ...base, team: { id: 't1', name: 'Альфа 2' } }))
    .mockResolvedValueOnce(Response.json({ ...base, sessionToken: token3 }))

  const created = await client.createTeam('Бета')
  expect(created.team.name).toBe('Бета')
  expect(created.teams).toEqual([teamA, teamB])
  expect(client.readSessionToken()).toBe(token1)

  const switched = await client.switchTeam('t1')
  expect(switched.team.id).toBe('t1')
  expect(client.readSessionToken()).toBe(token2)

  const profile = await client.updateProfile('Ольга Смирнова')
  expect(profile.account.user.name).toBe('Ольга Смирнова')
  expect(profile.syncedTasks).toBe(2)
  expect(taskNotifications).toHaveBeenCalledTimes(1)

  const renamed = await client.renameTeam('Альфа 2')
  expect(renamed.team.name).toBe('Альфа 2')

  await client.changePassword('old password', 'new strong password')
  expect(client.readSessionToken()).toBe(token3)
  unsub()
})

test('protocol limits count characters, line breaks and segments before starting a run', () => {
  const segments = (count: number, length: number) => Array.from({length: count}, () => ({rawText: '🙂'.repeat(length)}))
  expect(api.protocolLimit(segments(500, 1))).toBeUndefined()
  expect(api.protocolLimit(segments(501, 1))).toContain('501')
  expect(api.protocolLimit(segments(1, 3000))).toBeUndefined()
  expect(api.protocolLimit(segments(1, 3001))).toContain('3001')
  const exact = [...segments(19, 3000), ...segments(1, 2981)]
  expect(api.protocolLimit(exact)).toBeUndefined()
  exact[19].rawText += 'я'
  expect(api.protocolLimit(exact)).toContain('60001')
})

function sseResponse(chunks: string[], headers = { 'Content-Type': 'text/event-stream; charset=utf-8' }, status = 200) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
      controller.close()
    },
  })
  return new Response(stream, { status, headers })
}

test('createApiServices.suggestAgenda posts to /agendas/suggest and returns suggestion', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  const expected = {
    title: 'Еженедельная планёрка',
    items: [{ title: 'Смета', lead: 'Анна', minutes: 10, ref: { kind: 'task', id: 't1', meetingId: 'm1' }, reason: 'Просрочено' }],
    mode: 'live',
    agentMeta: { attempts: 1, repairs: 0, durationMs: 120 },
  }
  request.mockResolvedValueOnce(Response.json(expected))
  const result = await client.suggestAgenda({
    budgetMinutes: 30,
    date: '2026-12-15',
    title: '',
    mode: 'live',
    excludeRefs: [{ kind: 'question', id: 'q1', meetingId: 'm1' }],
  })
  expect(result).toEqual(expected)
  expect(request.mock.calls[1][0]).toBe('/api/agendas/suggest')
  expect(JSON.parse(String(request.mock.calls[1][1].body))).toEqual({
    budgetMinutes: 30,
    date: '2026-12-15',
    title: '',
    mode: 'live',
    excludeRefs: [{ kind: 'question', id: 'q1', meetingId: 'm1' }],
  })
})

test('protocolHref streams /runs/stream SSE progress frames (split chunks and : ping) and resolves on complete', async () => {
  const events: RunProgressEvent[] = []
  request.mockResolvedValueOnce(sseResponse([
    ': ping\n\nevent: progress\ndata: {"stage":"plan",',
    '"chunks":2}\n\nevent: progress\ndata: {"stage":"chunk_start","chunk":1,"total":2}\n\n',
    ': ping\r\n\r\nevent: progress\r\ndata: {"stage":"chunk_repair","chunk":1,"total":2}\r\n\r\n',
    'event: progress\ndata: {"stage":"chunk_done","chunk":1,"total":2,"completed":1}\n\n',
    'event: progress\ndata: {"stage":"finalize","chunks":2}\n\n',
    'event: complete\ndata: {"runId":"stream-run"}\n\n',
  ]))
  const href = await api.protocolHref(row, 'live', true, undefined, undefined, (ev) => events.push(ev))
  expect(href).toBe('/protocols/stream-run')
  expect(request.mock.calls[1][0]).toBe('/api/runs/stream')
  expect(events).toEqual([
    { stage: 'plan', chunks: 2 },
    { stage: 'chunk_start', chunk: 1, total: 2 },
    { stage: 'chunk_repair', chunk: 1, total: 2 },
    { stage: 'chunk_done', chunk: 1, total: 2, completed: 1 },
    { stage: 'finalize', chunks: 2 },
  ])
})

test('protocolHref rejects on SSE error frame without falling back to /runs', async () => {
  request.mockResolvedValueOnce(sseResponse([
    'event: progress\ndata: {"stage":"plan","chunks":1}\n\n',
    'event: error\ndata: {"status":503,"code":"provider_unavailable","detail":"Авторазбор временно недоступен."}\n\n',
  ]))
  await expect(api.protocolHref(row, 'live', true, undefined, undefined, () => {})).rejects.toMatchObject({
    message: 'Авторазбор временно недоступен.',
    status: 503,
  })
  expect(request).toHaveBeenCalledTimes(2)
})

test.each([
  ['HTTP 404', () => Response.json({ detail: 'Not found' }, { status: 404 })],
  ['HTTP 405', () => Response.json({ detail: 'Method not allowed' }, { status: 405 })],
  ['non-SSE content-type', () => Response.json({ runId: 'ignored' }, { status: 200 })],
  ['missing body reader', () => new Response(null, { headers: { 'Content-Type': 'text/event-stream' } })],
])('protocolHref falls back to /runs when /runs/stream returns %s', async (_label, makeStreamRes) => {
  request
    .mockResolvedValueOnce(makeStreamRes())
    .mockResolvedValueOnce(Response.json({ runId: 'fallback-run' }))
  const href = await api.protocolHref(row, 'live', true, undefined, undefined, () => {})
  expect(href).toBe('/protocols/fallback-run')
  expect(request.mock.calls.map(([u]) => u)).toEqual(['/api/session', '/api/runs/stream', '/api/runs'])
})

test('protocolHref in manual mode skips /runs/stream even when onProgress is passed', async () => {
  request.mockResolvedValueOnce(Response.json({ runId: 'manual-run' }))
  const onProgress = jest.fn()
  const href = await api.protocolHref(row, 'manual', true, undefined, undefined, onProgress)
  expect(href).toBe('/protocols/manual-run')
  expect(request.mock.calls.map(([u]) => u)).toEqual(['/api/session', '/api/runs'])
  expect(onProgress).not.toHaveBeenCalled()
})

test('protocolHref rejects if SSE stream closes without complete event and handles 401 session retry', async () => {
  request
    .mockResolvedValueOnce(Response.json({ detail: 'Expired' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ok: true }))
    .mockResolvedValueOnce(sseResponse([': ping\n\n']))

  await expect(api.protocolHref(row, 'live', true, undefined, undefined, () => {})).rejects.toThrow('прервался')
  expect(request.mock.calls.map(([u]) => u)).toEqual(['/api/session', '/api/runs/stream', '/api/session', '/api/runs/stream'])
})

test('listTasks matches assignee filter case-insensitively', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  const taskUpper = { id: 't1', meetingId: 'm1', title: 'Смета', assignee: 'АННА', status: 'todo', revision: 1 }
  const taskOther = { id: 't2', meetingId: 'm1', title: 'Договор', assignee: 'Олег', status: 'todo', revision: 1 }
  request.mockResolvedValueOnce(Response.json({ tasks: [taskUpper, taskOther] }))

  expect(await client.listTasks({ assignee: 'Анна' })).toEqual([taskUpper])
})

test('retries an idempotent request once on transient Firefox NetworkError and succeeds', async () => {
  request
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
    .mockResolvedValueOnce(Response.json(row))

  expect(await api.sharedMeetings.save(input, 'net-retry')).toEqual(row)
  expect(request).toHaveBeenCalledTimes(3)
  expect(JSON.parse(String(request.mock.calls[1][1].body)).requestId).toBe('net-retry')
  expect(JSON.parse(String(request.mock.calls[2][1].body)).requestId).toBe('net-retry')
})

test('translates Firefox NetworkError and TimeoutError into Russian user messages', async () => {
  request
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
  await expect(api.sharedMeetings.save(input, 'net-fail')).rejects.toThrow(
    'Нет связи с сервером. Проверьте подключение и повторите.',
  )

  const timeoutError = new DOMException('The operation timed out.', 'TimeoutError')
  request.mockRejectedValueOnce(timeoutError)
  await expect(api.sharedMeetings.save(input, 'time-fail')).rejects.toThrow(
    'Сервер не ответил вовремя. Повторите попытку.',
  )
})

test('does not retry non-idempotent POST requests without requestId on NetworkError', async () => {
  const client = loadApiClient()
  request
    .mockReset()
    .mockResolvedValueOnce(Response.json({ mode: 'team', authenticated: false }))
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
  await expect(client.signIn('/auth/login', { email: 'a@example.org', password: 'secret' })).rejects.toThrow(
    'Нет связи с сервером. Проверьте подключение и повторите.',
  )
  expect(request).toHaveBeenCalledTimes(2)
})

test('sharedMeetings.patchMetadata sends PATCH and returns updated meeting with latestRun', async () => {
  const updated = {
    ...row,
    title: 'Новое название',
    archived: true,
    latestRun: { runId: 'r1', phase: 'review', actionCount: 2, publishedCount: 0, sourceRevisionId: row.sourceRevisionId },
  }
  request.mockResolvedValueOnce(Response.json(updated))
  const res = await api.sharedMeetings.patchMetadata!(row.id, { title: 'Новое название', archived: true })
  expect(res).toEqual(updated)
  const [url, init] = request.mock.calls[1]
  expect(url).toBe('/api/meetings/' + row.id)
  expect(init.method).toBe('PATCH')
  expect(JSON.parse(String(init.body))).toEqual({ title: 'Новое название', archived: true })
})

test('sharedMeetings.remove sends DELETE to /meetings/:id', async () => {
  request.mockResolvedValueOnce(Response.json({ deleted: true }))
  await api.sharedMeetings.remove!(row.id)
  const [url, init] = request.mock.calls[1]
  expect(url).toBe('/api/meetings/' + row.id)
  expect(init.method).toBe('DELETE')
})

test('ensureSession resolving after signIn does not clobber signed-in session and stale cookie 401 does not log out (P1-1)', async () => {
  const client = loadApiClient()
  const unauthorized = jest.fn()
  client.subscribeUnauthorized(unauthorized)

  let resolveOldSession!: (res: Response) => void
  const oldSessionResponse = new Promise<Response>((resolve) => {
    resolveOldSession = resolve
  })
  let resolveStale401!: (res: Response) => void
  const stale401Response = new Promise<Response>((resolve) => {
    resolveStale401 = resolve
  })

  request
    .mockReset()
    .mockReturnValueOnce(oldSessionResponse) // first ensureSession (base /api/a)
    .mockResolvedValueOnce(Response.json({ mode: 'team', authenticated: true })) // ensureSession for /api
    .mockReturnValueOnce(stale401Response) // in-flight protected request (cookie-only, token=null)
    .mockResolvedValueOnce(Response.json(me)) // signIn (cookie-only, no sessionToken)
    .mockResolvedValueOnce(Response.json(me)) // getIdentity after signIn

  // Start slow ensureSession on an earlier epoch
  const staleEnsure = client.ensureSession('/api/a')

  // Start in-flight request on /api before signIn
  const staleProtected = client.apiFetch('/runs', undefined, { apiBaseUrl: '/api' })
  await new Promise((r) => setTimeout(r, 0))

  // Now user signs in (increments sessionEpoch, clears signedOut)
  await client.signIn('/auth/login', { email: me.user.email, password: 'secret' }, '/api')

  // Now the earlier ensureSession resolves with authenticated:false AND the earlier request resolves with 401
  resolveOldSession(Response.json({ mode: 'team', authenticated: false }))
  resolveStale401(Response.json({ detail: 'Expired' }, { status: 401 }))
  await staleEnsure
  await staleProtected

  // Neither stale response may trigger unauthorized or set signedOut=true!
  expect(unauthorized).not.toHaveBeenCalled()
  expect(await client.getIdentity(true, '/api')).toEqual(me)
})

test('BroadcastChannel filters mismatched or unscoped messages and survives postMessage errors (P1-7)', async () => {
  const posted: unknown[] = []
  let onMessage: ((event: MessageEvent) => void) | undefined
  let shouldThrow = false

  class MockBroadcastChannel {
    addEventListener(type: string, cb: (event: MessageEvent) => void) {
      if (type === 'message') onMessage = cb
    }
    postMessage(data: unknown) {
      if (shouldThrow) throw new Error('channel closed')
      posted.push(data)
    }
  }

  jest.resetModules()
  Object.defineProperty(globalThis, 'BroadcastChannel', { configurable: true, value: MockBroadcastChannel })
  const client = loadApiClient()
  const received = jest.fn()
  const unsub = client.subscribeEntity('task', received)

  client.setSyncScope('live:/api:team-a')
  client.notifyEntity('task')
  expect(received).toHaveBeenCalledTimes(1)
  expect(posted).toEqual([{ entity: 'task', scope: 'live:/api:team-a' }])

  // Message from a different team scope is ignored
  onMessage?.({ data: { entity: 'task', scope: 'live:/api:team-b' } } as MessageEvent)
  expect(received).toHaveBeenCalledTimes(1)

  // Unscoped message is rejected to preserve multi-tenant/sandbox isolation
  onMessage?.({ data: { entity: 'task' } } as MessageEvent)
  expect(received).toHaveBeenCalledTimes(1)

  // Message from matching scope is delivered
  onMessage?.({ data: { entity: 'task', scope: 'live:/api:team-a' } } as MessageEvent)
  expect(received).toHaveBeenCalledTimes(2)

  // Throwing postMessage must NOT break succeeded mutations
  shouldThrow = true
  expect(() => client.notifyEntity('task')).not.toThrow()
  expect(received).toHaveBeenCalledTimes(3)

  client.setSyncScope(null)
  unsub()
})

test('streamProtocolRun cancels reader on SSE error or abort and ignores malformed progress frames', async () => {
  const cancelledOnError = jest.fn(async () => {})
  const errorStream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        new TextEncoder().encode(
          'event: progress\ndata: {"stage":"bogus","chunks":1}\n\n' +
          'event: progress\ndata: {"stage":"plan","chunks":"bad"}\n\n' +
          'event: progress\ndata: {"stage":"plan","chunks":2}\n\n' +
          'event: error\ndata: {"status":503,"detail":"Сбой разбора"}\n\n',
        ),
      )
    },
    cancel: cancelledOnError,
  })
  const receivedEvents: RunProgressEvent[] = []
  request.mockResolvedValueOnce(
    new Response(errorStream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }),
  )
  await expect(
    api.protocolHref(row, 'live', true, undefined, undefined, (ev) => receivedEvents.push(ev)),
  ).rejects.toThrow('Сбой разбора')
  expect(receivedEvents).toEqual([{ stage: 'plan', chunks: 2 }])
  expect(cancelledOnError).toHaveBeenCalledTimes(1)

  // Abort cancels in-flight stream reader cleanly
  const cancelledOnAbort = jest.fn(async () => {})
  const hangingStream = new ReadableStream<Uint8Array>({
    start() {},
    cancel: cancelledOnAbort,
  })
  request.mockResolvedValueOnce(
    new Response(hangingStream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }),
  )
  const controller = new AbortController()
  const pending = api.protocolHref(row, 'live', true, undefined, undefined, () => {}, controller.signal)
  setTimeout(() => controller.abort(new DOMException('Aborted', 'AbortError')), 10)
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  expect(cancelledOnAbort).toHaveBeenCalledTimes(1)
})

test('createApiServices.generateDigest posts to /followup/digest and listMeetings bounds concurrency', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  const digest = {
    scopeTitle: 'Все встречи',
    asOfDate: '2026-12-20',
    headline: 'Все задачи в работе',
    highlights: [],
    risks: [],
    nextSteps: [],
    shareText: 'Дайджест',
    mode: 'live' as const,
  }
  request.mockResolvedValueOnce(Response.json(digest))
  const signal = new AbortController().signal
  const out = await client.generateDigest({ meetingId: null, asOfDate: '2026-12-20', mode: 'live' }, signal)
  expect(out).toEqual(digest)
  expect(request.mock.calls[1][0]).toBe('/api/followup/digest')
  expect(request.mock.calls[1][1].signal).toBe(signal)

  // Verify listMeetings bounds concurrency to exactly 6 simultaneous fetches deterministically
  const manySummaries = Array.from({ length: 12 }, (_, i) => ({
    ...summary,
    id: `m-${i}`,
    sourceRevisionId: `r-${i}`,
  }))
  let inFlight = 0
  let maxInFlight = 0
  const pendingReleases: Array<() => void> = []
  let batchReadyResolve!: () => void
  const firstBatchReady = new Promise<void>((r) => { batchReadyResolve = r })
  request.mockImplementation(async (url: string) => {
    if (url === '/api/meetings') return Response.json({ meetings: manySummaries })
    inFlight++
    maxInFlight = Math.max(maxInFlight, inFlight)
    if (inFlight === 6) batchReadyResolve()
    await new Promise<void>((resolve) => { pendingReleases.push(resolve) })
    inFlight--
    const match = /\/api\/meetings\/(m-\d+)\?sourceRevisionId=(r-\d+)/.exec(url)
    return Response.json({ ...row, id: match?.[1] ?? 'm-0', sourceRevisionId: match?.[2] ?? 'r-0' })
  })
  let done = false
  const loadingPromise = api.listMeetings().finally(() => { done = true })
  await firstBatchReady
  expect(maxInFlight).toBe(6)
  expect(pendingReleases).toHaveLength(6)
  while (!done) {
    while (pendingReleases.length > 0) {
      pendingReleases.shift()!()
    }
    await new Promise((r) => setImmediate(r))
  }
  const loaded = await loadingPromise
  expect(loaded).toHaveLength(12)
  expect(maxInFlight).toBe(6)
})

test('401 unauthenticated on /auth/switch-team, /auth/profile, and /auth/password expires team session while bad_credentials on /auth/password does not', async () => {
  jest.resetModules()
  const client = loadApiClient()
  const onUnauthorized = jest.fn()
  const unsub = client.subscribeUnauthorized(onUnauthorized)
  const fakeFetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.endsWith('/api/session')) return Response.json({ ok: true, mode: 'team', authenticated: false })
    if (url.endsWith('/api/auth/login')) {
      return Response.json({
        mode: 'team', role: 'owner', permissions: ['read'], sessionToken: 'tok-1',
        user: { id: 'u1', name: 'Анна', email: 'a@example.test' },
        team: { id: 't1', name: 'Команда' },
      })
    }
    if (url.endsWith('/api/auth/password')) {
      return Response.json({ detail: 'Неверный пароль', code: 'bad_credentials' }, { status: 401 })
    }
    if (url.endsWith('/api/auth/switch-team')) {
      return Response.json({ detail: 'Сессия истекла', code: 'unauthenticated' }, { status: 401 })
    }
    throw new Error('Unexpected URL ' + url)
  })
  globalThis.fetch = fakeFetch as unknown as typeof fetch

  try {
    await client.signIn('/auth/login', { email: 'a@example.test', password: 'secret' })

    // Wrong current password (401 bad_credentials) must NOT expire session
    await expect(client.apiJson('/auth/password', { currentPassword: 'wrong', newPassword: 'Valid_Password1!' })).rejects.toThrow('Неверный пароль')
    expect(onUnauthorized).not.toHaveBeenCalled()
    expect(client.readSessionToken()).toBe('tok-1')

    // Expired session (401 unauthenticated) on /auth/switch-team MUST expire session
    await expect(client.apiJson('/auth/switch-team', { teamId: 't2' })).rejects.toThrow('Сессия истекла')
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
    expect(client.readSessionToken()).toBeNull()
  } finally {
    unsub()
    client.clearSession()
  }
})

test('createApiServices forwards AbortSignal on listMeetings, listTasks, getTask, listQuestions and validates searchSources items', async () => {
  jest.resetModules()
  const client = loadApiClient()
  const services = client.createApiServices(() => 'Анна', '/api')
  const controller = new AbortController()
  const seenSignals: Array<{ url: string; signal?: AbortSignal | null }> = []
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    seenSignals.push({ url, signal: init?.signal })
    if (url.endsWith('/api/session')) return Response.json({ ok: true })
    if (url.endsWith('/api/runs')) return Response.json({ meetings: [] })
    if (url.endsWith('/api/tasks')) return Response.json({ tasks: [] })
    if (url.endsWith('/api/tasks/t1')) return Response.json({ id: 't1', title: 'Задача', meetingId: 'm1', status: 'todo', revision: 1 })
    if (url.endsWith('/api/questions')) return Response.json({ questions: [] })
    if (url.includes('/api/sources/search')) {
      return Response.json({
        results: [
          { meetingId: 'm1', meetingTitle: 'Планёрка', meetingDate: '2026-12-12', segmentId: 's1', text: 'Смета' },
          { broken: true },
          null,
        ],
      })
    }
    throw new Error('Unexpected URL ' + url)
  }) as unknown as typeof fetch

  await services.listMeetings(controller.signal)
  await services.listTasks({}, controller.signal)
  await services.listTasks(controller.signal)
  await services.getTask('t1', controller.signal)
  await services.listQuestions(controller.signal)
  const hits = await services.searchSources('смета')

  expect(hits).toHaveLength(1)
  expect(hits[0].segmentId).toBe('s1')
  const taskCalls = seenSignals.filter((s) => s.url.endsWith('/api/tasks'))
  expect(taskCalls).toHaveLength(2)
  expect(taskCalls.every((c) => c.signal === controller.signal)).toBe(true)
  for (const path of ['/api/runs', '/api/tasks', '/api/tasks/t1', '/api/questions']) {
    const call = seenSignals.find((s) => s.url.endsWith(path))
    expect(call?.signal).toBe(controller.signal)
  }
})

test('createApiServices.generateDigest forwards body.signal without serializing it into JSON', async () => {
  const { createApiServices } = loadApiClient()
  const services = createApiServices(() => '/api')
  const controller = new AbortController()
  let receivedSignal: AbortSignal | null | undefined
  let receivedBody: Record<string, unknown> | undefined
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/api/session')) {
      return Response.json({ ok: true, mode: 'team', authenticated: true })
    }
    receivedSignal = init?.signal
    receivedBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
    return Response.json({
      scopeTitle: 'Все встречи команды',
      asOfDate: '2026-12-14',
      headline: 'Сводка готова',
      highlights: [],
      risks: [],
      nextSteps: [],
      shareText: 'Сводка готова',
      mode: 'live',
    })
  }) as unknown as typeof fetch

  const result = await services.generateDigest({
    meetingId: null,
    asOfDate: '2026-12-14',
    mode: 'live',
    signal: controller.signal,
  })
  expect(result.headline).toBe('Сводка готова')
  expect(receivedBody).toEqual({ meetingId: null, asOfDate: '2026-12-14', mode: 'live' })
  expect(receivedSignal).toBeDefined()
  expect(receivedSignal?.aborted).toBe(false)
  controller.abort()
  expect(receivedSignal?.aborted).toBe(true)
})
