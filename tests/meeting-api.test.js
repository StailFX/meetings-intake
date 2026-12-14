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
