const fs = require('node:fs')
const ts = require('typescript')
function load(meetings) {
  const exports = {}
  const source = fs.readFileSync(require.resolve('../src/sandboxServices.ts'), 'utf8')
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText
  new Function('exports', 'require', js)(exports, name => ({
    './meetingStorage': meetings, './agendaStorage': {}, './apiClient': { subscribeEntity: jest.fn(), notifyEntity: jest.fn() },
  })[name])
  return exports.createSandboxServices()
}
const row = { id: 'm', sourceRevisionId: 'old', title: 'Synthetic', meetingDate: '2026-12-12', timeZone: 'Europe/Moscow',
  participants: ['Анна'], transcript: { segments: [{ id: 'old:s1', rawText: 'К пятнице', startMs: 1200, endMs: 2300, speakerId: 'Анна' }] } }
test('local source resolves immutable old revision and preserves source timing', async () => {
  const getMeeting = jest.fn().mockResolvedValue(row)
  const services = load({ getMeeting })
  const source = await services.getSource('m', 'old:s1')
  expect(getMeeting).toHaveBeenCalledWith('m', 'old')
  expect(source.segments[0]).toMatchObject({ text: 'К пятнице', startMs: 1200, endMs: 2300 })
  expect(source.meeting.sourceRevisionId).toBe('old')
  expect(source.linkedTasks).toEqual([])
})
test('missing segment and foreign meeting do not show unrelated data', async () => {
  await expect(load({ getMeeting: async () => row }).getSource('m', 'old:s9')).rejects.toThrow()
  await expect(load({ getMeeting: async () => undefined }).getSource('foreign', 'old:s1')).rejects.toThrow()
})
test('sandbox lists real imports without pretending publication or server connectivity', async () => {
  const services = load({ listMeetings: async () => [row] })
  expect(await services.listSourceMeetings()).toMatchObject([{ id: 'm', runId: null, mode: null, sourceRevisionId: 'old' }])
  expect(await services.listTasks()).toEqual([])
  await expect(services.seedDemo()).rejects.toThrow('синтетическую')
})
