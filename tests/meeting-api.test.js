const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function load(name, deps = {}, globals = {}) {
  const code = fs.readFileSync(path.join(__dirname, '../src/' + name + '.ts'), 'utf8')
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  const keys = Object.keys(globals)
  const values = keys.map((k) => globals[k])
  new Function('exports', 'require', 'BroadcastChannel', ...keys, js)(
    exports,
    (key) => deps[key],
    undefined,
    ...values,
  )
  return exports
}

function loadApiClient(globals = {}) {
  const releaseRuntime = load('releaseRuntime', {}, globals)
  return load('apiClient', { './agendaStorage': {}, './releaseRuntime': releaseRuntime }, globals)
}

const row = { id: 'm1', revision: 1, sourceRevisionId: 'r1', title: 'Пилот', meetingDate: '2026-12-12',
  timeZone: 'Europe/Moscow', participants: ['Анна'], createdAt: '2026-12-12', updatedAt: '2026-12-12',
  transcript: { original: 'Анна: Готово', words: [], segments: [{ id: 'r1:s1', ordinal: 0, rawText: 'Анна: Готово',
    speakerId: 'Анна', startMs: null, endMs: null }], sourceKind: 'text', schemaVersion: 1, normalizerVersion: 1, timingOrigin: null } }
const { title, meetingDate, timeZone, participants, transcript } = row
const input = { title, meetingDate, timeZone, participants, transcript }
const summary = { id: row.id, sourceRevisionId: row.sourceRevisionId, title, meetingDate, updatedAt: row.updatedAt, segmentCount: 1 }
let api
const oldFetch = global.fetch
beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValueOnce(Response.json({ ok: true }))
  api = load('meetingApi', { './apiClient': loadApiClient(), './meetingStorage': {} })
})
afterEach(() => { global.fetch = oldFetch })

test('reads lightweight list and the requested immutable revision', async () => {
  global.fetch.mockResolvedValueOnce(Response.json({ meetings: [summary] })).mockResolvedValueOnce(Response.json(row))
  expect(await api.sharedMeetings.list()).toEqual([summary])
  expect(await api.sharedMeetings.get('m1', 'r1')).toEqual(row)
  expect(global.fetch.mock.calls.map(([url]) => url)).toEqual(['/api/session', '/api/meetings', '/api/meetings/m1?sourceRevisionId=r1'])
})

test('retries the same update with the expected version and same receipt key', async () => {
  global.fetch.mockResolvedValueOnce(Response.json({ detail: 'Перегрузка' }, {status: 500}))
    .mockResolvedValueOnce(Response.json(row))
  await expect(api.sharedMeetings.save(input, 'receipt', 'm1', 1)).rejects.toThrow('Перегрузка')
  expect(await api.sharedMeetings.save(input, 'receipt', 'm1', 1)).toEqual(row)
  for (const [, init] of global.fetch.mock.calls.slice(1)) {
    expect(JSON.parse(init.body)).toEqual({ ...input, requestId: 'receipt', meetingId: 'm1', expectedRevision: 1 })
    expect(init.credentials).toBe('same-origin')
  }
})

test.each([400, 409, 422, 500])('surfaces server %s', async (status) => {
  global.fetch.mockResolvedValueOnce(Response.json({detail: 'Обновите данные встречи'}, {status}))
  await expect(api.sharedMeetings.save(input, 'k')).rejects.toThrow('Обновите данные встречи')
})

test('propagates network timeout without local persistence', async () => {
  global.fetch.mockRejectedValueOnce(new Error('timeout'))
  await expect(api.sharedMeetings.save(input, 'k')).rejects.toThrow('timeout')
})

test('refuses another returned revision and malformed lists', async () => {
  global.fetch.mockResolvedValueOnce(Response.json(row)).mockResolvedValueOnce(Response.json({meetings: [{}]}))
  await expect(api.sharedMeetings.get('m1', 'r2')).rejects.toThrow()
  await expect(api.sharedMeetings.list()).rejects.toThrow()
})

test('launches F2 using the canonical meeting, source revision and protocol route', async () => {
  global.fetch.mockResolvedValueOnce(Response.json({ runId: 'the-run' }))
  expect(await api.protocolHref(row, 'manual', true)).toEqual('/protocols/the-run')
  expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toMatchObject({
    meetingId: 'm1', sourceRevisionId: 'r1', requestId: 'import:r1:manual', transcript: row.transcript.original,
  })
})

test('public readers use shared revisions and preserve the reader contract', async () => {
  global.fetch.mockResolvedValueOnce(Response.json({ meetings: [summary] })).mockResolvedValueOnce(Response.json(row))
  expect(await api.listMeetings()).toEqual([row])
  global.fetch.mockResolvedValueOnce(Response.json(row))
  expect(await api.getSegment(row.id, 'r1:s1')).toMatchObject({ rawText: 'Анна: Готово', sourceRevisionId: 'r1' })
  global.fetch.mockResolvedValueOnce(Response.json({detail:'Нет встречи'}, { status: 404 }))
  expect(await api.getSegment('unknown', 'r1:s1')).toBeUndefined()
})

test('source list associates only a protocol of the current revision', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  global.fetch.mockResolvedValueOnce(Response.json({ meetings: [{ ...summary, sourceRevisionId: 'old', runId: 'old-run' }] }))
    .mockResolvedValueOnce(Response.json({meetings: [summary]}))
  expect(await client.listSourceMeetings()).toMatchObject([{ id: row.id, runId: null, publishedCount: 0 }])
})

test('BroJS cross-origin uses live VPS API, credentials include, sessionToken header, and 401 single retry', async () => {
  const store = new Map()
  const sessionStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  }
  const win = { location: { origin: 'https://ift-1.brojs.ru', hostname: 'ift-1.brojs.ru' } }
  global.fetch = jest.fn()
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'tok-1' }))
    .mockResolvedValueOnce(Response.json({ detail: 'Сессия истекла' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'tok-2' }))
    .mockResolvedValueOnce(Response.json({ meetings: [summary] }))

  const clientMod = loadApiClient({ window: win, sessionStorage })
  const meetingApi = load('meetingApi', { './apiClient': clientMod, './meetingStorage': {} }, { window: win, sessionStorage })

  expect(await meetingApi.sharedMeetings.list()).toEqual([summary])
  expect(store.get('replica.session.token.v1')).toBe('tok-2')
  expect(global.fetch.mock.calls.map(([url]) => url)).toEqual([
    'https://replica.readmepls.ru/api/session',
    'https://replica.readmepls.ru/api/meetings',
    'https://replica.readmepls.ru/api/session',
    'https://replica.readmepls.ru/api/meetings',
  ])
  expect(global.fetch.mock.calls[0][1].credentials).toBe('include')
  expect(global.fetch.mock.calls[1][1].credentials).toBe('include')
  expect(global.fetch.mock.calls[1][1].headers).toEqual({ 'X-Replica-Session': 'tok-1' })
  expect(global.fetch.mock.calls[3][1].headers).toEqual({ 'X-Replica-Session': 'tok-2' })
})

test('401 retry happens at most once and falls back to memory token when sessionStorage throws', async () => {
  const sessionStorage = {
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
    removeItem: () => { throw new Error('blocked') },
  }
  global.fetch = jest.fn()
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'mem-1' }))
    .mockResolvedValueOnce(Response.json({ detail: 'Unauthorized' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ok: true, sessionToken: 'mem-2' }))
    .mockResolvedValueOnce(Response.json({ detail: 'Still unauthorized' }, { status: 401 }))

  const clientMod = loadApiClient({ sessionStorage })
  await expect(clientMod.apiJson('/runs')).rejects.toThrow('Still unauthorized')
  expect(global.fetch).toHaveBeenCalledTimes(4)
  expect(global.fetch.mock.calls[1][1].headers).toEqual({ 'X-Replica-Session': 'mem-1' })
  expect(global.fetch.mock.calls[3][1].headers).toEqual({ 'X-Replica-Session': 'mem-2' })
})

const me = {
  mode: 'team', role: 'viewer', permissions: ['read'],
  team: { id: 't', name: 'Лес' }, user: { id: 'u', name: 'Анна', email: 'a@example.org' },
}

test('a guest in team mode sees login without requesting a protected resource', async () => {
  const client = loadApiClient()
  global.fetch.mockReset().mockResolvedValueOnce(Response.json({ mode: 'team', authenticated: false }))
  await expect(client.getIdentity(false)).rejects.toMatchObject({ status: 401 })
  expect(global.fetch).toHaveBeenCalledTimes(1)
  expect(global.fetch.mock.calls[0][0]).toBe('/api/session')
})

test('team mode without a flag restores identity and never retries a protected 401 anonymously', async () => {
  const client = loadApiClient()
  const expired = jest.fn()
  client.subscribeUnauthorized(expired)
  global.fetch.mockReset()
    .mockResolvedValueOnce(Response.json({ mode: 'team' }))
    .mockResolvedValueOnce(Response.json(me))
    .mockResolvedValueOnce(Response.json({ ...me, sessionToken: 'x'.repeat(64) }))
    .mockResolvedValueOnce(Response.json({ detail: 'Войдите' }, { status: 401 }))
  expect(await client.getIdentity(false)).toEqual(me)
  expect(await client.signIn('/auth/login', { email: me.user.email, password: 'example' })).toEqual(me)
  await expect(client.apiJson('/runs')).rejects.toMatchObject({ status: 401 })
  expect(global.fetch.mock.calls.map(([url]) => url)).toEqual(['/api/session', '/api/auth/me', '/api/auth/login', '/api/runs'])
  expect(global.fetch.mock.calls[3][1].headers['X-Replica-Session']).toBe('x'.repeat(64))
  expect(expired).toHaveBeenCalledTimes(1)
  expect(client.readSessionToken()).toBeNull()
})

test('anonymous session skips me and flagged legacy server stays anonymous', async () => {
  const client = loadApiClient()
  expect(await client.getIdentity(false)).toBeNull()
  expect(global.fetch).toHaveBeenCalledTimes(1)
  global.fetch.mockResolvedValueOnce(Response.json({ mode: 'legacy' }))
  expect(await client.getIdentity(true)).toBeNull()
})

test.each([400, 500])('team login reports HTTP %i', async status => {
  const client = loadApiClient()
  global.fetch.mockResolvedValueOnce(Response.json({ detail: 'Ошибка' }, { status }))
  await expect(client.signIn('/auth/login', {})).rejects.toMatchObject({ status })
})

test('team bootstrap propagates timeouts and can be retried', async () => {
  const client = loadApiClient()
  global.fetch.mockReset().mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce(Response.json({ ok: true }))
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
  global.fetch.mockReset()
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
  const segments = (count, length) => Array.from({length: count}, () => ({rawText: '🙂'.repeat(length)}))
  expect(api.protocolLimit(segments(500, 1))).toBeUndefined()
  expect(api.protocolLimit(segments(501, 1))).toContain('501')
  expect(api.protocolLimit(segments(1, 3000))).toBeUndefined()
  expect(api.protocolLimit(segments(1, 3001))).toContain('3001')
  const exact = [...segments(19, 3000), ...segments(1, 2981)]
  expect(api.protocolLimit(exact)).toBeUndefined()
  exact[19].rawText += 'я'
  expect(api.protocolLimit(exact)).toContain('60001')
})

function sseResponse(chunks, headers = { 'Content-Type': 'text/event-stream; charset=utf-8' }, status = 200) {
  const encoder = new TextEncoder()
  let idx = 0
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(headers),
    body: {
      getReader() {
        return {
          async read() {
            if (idx >= chunks.length) return { done: true, value: undefined }
            return { done: false, value: encoder.encode(chunks[idx++]) }
          },
          releaseLock() {},
          async cancel() {},
        }
      },
      async cancel() {},
    },
    async json() { return null },
    async text() { return chunks.join('') },
  }
}

test('createApiServices.suggestAgenda posts to /agendas/suggest and returns suggestion', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  const expected = {
    title: 'Еженедельная планёрка',
    items: [{ title: 'Смета', lead: 'Анна', minutes: 10, ref: { kind: 'task', id: 't1', meetingId: 'm1' }, reason: 'Просрочено' }],
    mode: 'live',
    agentMeta: { attempts: 1, repairs: 0, durationMs: 120 },
  }
  global.fetch.mockResolvedValueOnce(Response.json(expected))
  const result = await client.suggestAgenda({
    budgetMinutes: 30,
    date: '2026-12-15',
    title: '',
    mode: 'live',
    excludeRefs: [{ kind: 'question', id: 'q1', meetingId: 'm1' }],
  })
  expect(result).toEqual(expected)
  expect(global.fetch.mock.calls[1][0]).toBe('/api/agendas/suggest')
  expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({
    budgetMinutes: 30,
    date: '2026-12-15',
    title: '',
    mode: 'live',
    excludeRefs: [{ kind: 'question', id: 'q1', meetingId: 'm1' }],
  })
})

test('protocolHref streams /runs/stream SSE progress frames (split chunks and : ping) and resolves on complete', async () => {
  const events = []
  global.fetch.mockResolvedValueOnce(sseResponse([
    ': ping\n\nevent: progress\ndata: {"stage":"plan",',
    '"chunks":2}\n\nevent: progress\ndata: {"stage":"chunk_start","chunk":1,"total":2}\n\n',
    ': ping\r\n\r\nevent: progress\r\ndata: {"stage":"chunk_repair","chunk":1,"total":2}\r\n\r\n',
    'event: progress\ndata: {"stage":"chunk_done","chunk":1,"total":2,"completed":1}\n\n',
    'event: progress\ndata: {"stage":"finalize","chunks":2}\n\n',
    'event: complete\ndata: {"runId":"stream-run"}\n\n',
  ]))
  const href = await api.protocolHref(row, 'live', true, undefined, undefined, (ev) => events.push(ev))
  expect(href).toBe('/protocols/stream-run')
  expect(global.fetch.mock.calls[1][0]).toBe('/api/runs/stream')
  expect(events).toEqual([
    { stage: 'plan', chunks: 2 },
    { stage: 'chunk_start', chunk: 1, total: 2 },
    { stage: 'chunk_repair', chunk: 1, total: 2 },
    { stage: 'chunk_done', chunk: 1, total: 2, completed: 1 },
    { stage: 'finalize', chunks: 2 },
  ])
})

test('protocolHref rejects on SSE error frame without falling back to /runs', async () => {
  global.fetch.mockResolvedValueOnce(sseResponse([
    'event: progress\ndata: {"stage":"plan","chunks":1}\n\n',
    'event: error\ndata: {"status":503,"code":"provider_unavailable","detail":"Авторазбор временно недоступен."}\n\n',
  ]))
  await expect(api.protocolHref(row, 'live', true, undefined, undefined, () => {})).rejects.toMatchObject({
    message: 'Авторазбор временно недоступен.',
    status: 503,
  })
  expect(global.fetch).toHaveBeenCalledTimes(2)
})

test.each([
  ['HTTP 404', () => Response.json({ detail: 'Not found' }, { status: 404 })],
  ['HTTP 405', () => Response.json({ detail: 'Method not allowed' }, { status: 405 })],
  ['non-SSE content-type', () => Response.json({ runId: 'ignored' }, { status: 200 })],
  ['missing body reader', () => ({ ok: true, status: 200, headers: new Headers({ 'Content-Type': 'text/event-stream' }), body: null })],
])('protocolHref falls back to /runs when /runs/stream returns %s', async (_label, makeStreamRes) => {
  global.fetch
    .mockResolvedValueOnce(makeStreamRes())
    .mockResolvedValueOnce(Response.json({ runId: 'fallback-run' }))
  const href = await api.protocolHref(row, 'live', true, undefined, undefined, () => {})
  expect(href).toBe('/protocols/fallback-run')
  expect(global.fetch.mock.calls.map(([u]) => u)).toEqual(['/api/session', '/api/runs/stream', '/api/runs'])
})

test('protocolHref in manual mode skips /runs/stream even when onProgress is passed', async () => {
  global.fetch.mockResolvedValueOnce(Response.json({ runId: 'manual-run' }))
  const onProgress = jest.fn()
  const href = await api.protocolHref(row, 'manual', true, undefined, undefined, onProgress)
  expect(href).toBe('/protocols/manual-run')
  expect(global.fetch.mock.calls.map(([u]) => u)).toEqual(['/api/session', '/api/runs'])
  expect(onProgress).not.toHaveBeenCalled()
})

test('protocolHref rejects if SSE stream closes without complete event and handles 401 session retry', async () => {
  global.fetch
    .mockResolvedValueOnce(Response.json({ detail: 'Expired' }, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ ok: true }))
    .mockResolvedValueOnce(sseResponse([': ping\n\n']))

  await expect(api.protocolHref(row, 'live', true, undefined, undefined, () => {})).rejects.toThrow('прервался')
  expect(global.fetch.mock.calls.map(([u]) => u)).toEqual(['/api/session', '/api/runs/stream', '/api/session', '/api/runs/stream'])
})

test('listTasks matches assignee filter case-insensitively', async () => {
  const client = loadApiClient().createApiServices(() => 'Анна')
  const taskUpper = { id: 't1', meetingId: 'm1', title: 'Смета', assignee: 'АННА', status: 'todo', revision: 1 }
  const taskOther = { id: 't2', meetingId: 'm1', title: 'Договор', assignee: 'Олег', status: 'todo', revision: 1 }
  global.fetch.mockResolvedValueOnce(Response.json({ tasks: [taskUpper, taskOther] }))

  expect(await client.listTasks({ assignee: 'Анна' })).toEqual([taskUpper])
})

test('retries an idempotent request once on transient Firefox NetworkError and succeeds', async () => {
  global.fetch
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
    .mockResolvedValueOnce(Response.json(row))

  expect(await api.sharedMeetings.save(input, 'net-retry')).toEqual(row)
  expect(global.fetch).toHaveBeenCalledTimes(3)
  expect(JSON.parse(global.fetch.mock.calls[1][1].body).requestId).toBe('net-retry')
  expect(JSON.parse(global.fetch.mock.calls[2][1].body).requestId).toBe('net-retry')
})

test('translates Firefox NetworkError and TimeoutError into Russian user messages', async () => {
  global.fetch
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
  await expect(api.sharedMeetings.save(input, 'net-fail')).rejects.toThrow(
    'Нет связи с сервером. Проверьте подключение и повторите.',
  )

  const timeoutError = new DOMException('The operation timed out.', 'TimeoutError')
  global.fetch.mockRejectedValueOnce(timeoutError)
  await expect(api.sharedMeetings.save(input, 'time-fail')).rejects.toThrow(
    'Сервер не ответил вовремя. Повторите попытку.',
  )
})

test('does not retry non-idempotent POST requests without requestId on NetworkError', async () => {
  const client = loadApiClient()
  global.fetch
    .mockReset()
    .mockResolvedValueOnce(Response.json({ mode: 'team', authenticated: false }))
    .mockRejectedValueOnce(new TypeError('NetworkError when attempting to fetch resource.'))
  await expect(client.signIn('/auth/login', { email: 'a@example.org', password: 'secret' })).rejects.toThrow(
    'Нет связи с сервером. Проверьте подключение и повторите.',
  )
  expect(global.fetch).toHaveBeenCalledTimes(2)
})

test('sharedMeetings.patchMetadata sends PATCH and returns updated meeting with latestRun', async () => {
  const updated = {
    ...row,
    title: 'Новое название',
    archived: true,
    latestRun: { runId: 'r1', phase: 'review', actionCount: 2, publishedCount: 0, sourceRevisionId: row.sourceRevisionId },
  }
  global.fetch.mockResolvedValueOnce(Response.json(updated))
  const res = await api.sharedMeetings.patchMetadata(row.id, { title: 'Новое название', archived: true })
  expect(res).toEqual(updated)
  const [url, init] = global.fetch.mock.calls[1]
  expect(url).toBe('/api/meetings/' + row.id)
  expect(init.method).toBe('PATCH')
  expect(JSON.parse(init.body)).toEqual({ title: 'Новое название', archived: true })
})

test('sharedMeetings.remove sends DELETE to /meetings/:id', async () => {
  global.fetch.mockResolvedValueOnce(Response.json({ deleted: true }))
  await api.sharedMeetings.remove(row.id)
  const [url, init] = global.fetch.mock.calls[1]
  expect(url).toBe('/api/meetings/' + row.id)
  expect(init.method).toBe('DELETE')
})
