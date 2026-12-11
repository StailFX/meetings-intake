const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function load(name, deps) {
  const code = fs.readFileSync(path.join(__dirname, '../src/' + name + '.ts'), 'utf8')
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText
  const exports = {}
  new Function('exports', 'require', 'BroadcastChannel', js)(exports, (key) => deps[key], undefined)
  return exports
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
  api = load('meetingApi', { './apiClient': load('apiClient', { './agendaStorage': {} }), './meetingStorage': {} })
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
  const client = load('apiClient', { './agendaStorage': {} }).createApiServices(() => 'Анна')
  global.fetch.mockResolvedValueOnce(Response.json({ meetings: [{ ...summary, sourceRevisionId: 'old', runId: 'old-run' }] }))
    .mockResolvedValueOnce(Response.json({meetings: [summary]}))
  expect(await client.listSourceMeetings()).toMatchObject([{ id: row.id, runId: null, publishedCount: 0 }])
})
