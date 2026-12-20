jest.mock('../src/meetingStorage')
jest.mock('../src/apiClient', () => ({ notifyEntity: jest.fn(), subscribeEntity: jest.fn() }))

import { createSandboxServices } from '../src/sandboxServices'
import * as storage from '../src/meetingStorage'

function load(meetings: {getMeeting?: () => Promise<typeof row | undefined>, listMeetings?: () => Promise<typeof row[]>}) {
  Object.assign(storage, meetings)
  return createSandboxServices()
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

test('sandbox suggestAgenda builds deterministic topics locally with zero network calls', async () => {
  const prevFetch = global.fetch
  const fetchSpy = jest.fn()
  global.fetch = fetchSpy
  try {
    const services = load({})
    const liveReq = await services.suggestAgenda({
      budgetMinutes: 20,
      date: '2026-12-15',
      title: '',
      mode: 'live',
      excludeRefs: [],
    })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(liveReq.title).toContain('15.12.2026')
    expect(liveReq.mode).toBe('fallback')
    expect(liveReq.fallbackReason).toBeTruthy()
    expect(liveReq.items.length).toBeGreaterThanOrEqual(2)
    expect(liveReq.items.every((item) => Number.isInteger(item.minutes) && item.minutes >= 2 && item.ref === null && item.reason)).toBe(true)
    expect(liveReq.items.reduce((sum, item) => sum + item.minutes, 0)).toBe(20)

    const manualReq = await services.suggestAgenda({
      budgetMinutes: 15,
      date: '2026-12-15',
      title: 'Своё название',
      mode: 'manual',
      excludeRefs: [],
    })
    expect(manualReq.title).toBe('Своё название')
    expect(manualReq.mode).toBe('manual')
    expect(manualReq.items.reduce((sum, item) => sum + item.minutes, 0)).toBe(15)
  } finally {
    global.fetch = prevFetch
  }
})
