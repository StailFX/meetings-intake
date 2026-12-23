jest.useFakeTimers({ now: new Date(2026, 11, 20, 12) })
afterAll(() => { jest.useRealTimers() })

import { addDays, formatDateRange, meetingDate, meetingRangeLabel, nextWeekday } from '../src/features/landing/model/dates'
import { workspaceFor } from '../src/features/landing/model/workspaceExample'
import { scenarios } from '../src/features/landing/model/scenarios'
import { initialState, reducer } from '../src/features/landing/model/demoState'

const advance = (state: typeof initialState) => reducer(state, { type: 'advance', from: state.step })
const setDate = (state: typeof initialState, date: string | null) => reducer(state, { type: 'setDate', date })

const wedDate = nextWeekday(meetingDate, 3)
const thuDate = nextWeekday(meetingDate, 4)
const beforeMeeting = addDays(meetingDate, -1)
const laterDate = addDays(meetingDate, 5)

test('relative deadlines use the next matching weekday across week boundaries', () => {
  expect(nextWeekday('2026-12-18', 3)).toBe('2026-12-23')
  expect(nextWeekday('2026-12-31', 5)).toBe('2027-01-01')
})

test('formatDateRange handles same-month, cross-month, and cross-year spans dynamically', () => {
  expect(formatDateRange('2026-12-15', '2026-12-18')).toBe('15–18 декабря')
  expect(formatDateRange('2026-11-29', '2026-12-02')).toBe('29 ноября – 2 декабря')
  expect(formatDateRange('2026-12-30', '2027-01-02')).toMatch(/^30 декабря – 2 января 2027/)
  expect(meetingRangeLabel).toBe('20–23 декабря')
})

test('an edited date stays local through publication, completion, reopening and undo', () => {
  expect(workspaceFor(initialState).status).toBe('Черновик')
  const draft = setDate(initialState, thuDate)
  let state = draft
  for (const step of ['pending', 'todo', 'in_progress', 'done', 'in_progress']) {
    const previous = state
    state = advance(previous)
    expect(state.step).toBe(step)
    expect(state.date).toBe(thuDate)
    expect(setDate(state, null)).toEqual(state)
    expect(reducer(state, { type: 'advance', from: previous.step })).toEqual(state)
    expect(reducer(state, { type: 'back' })).toEqual(previous)
  }
  for (let i = 0; i < 5; i++) state = reducer(state, { type: 'back' })
  expect(state).toEqual(draft)
  expect(reducer(state, { type: 'back' })).toEqual(state)
  expect(scenarios[0].date).toBe(wedDate)
})

test('publication requires a date even if the scenario originally had one', () => {
  const cleared = setDate(initialState, null)
  expect(cleared.date).toBeNull()
  expect(advance(cleared)).toEqual(cleared)
  const undated = reducer(initialState, { type: 'select', index: 3 })
  expect(advance(undated)).toEqual(undated)
  expect(advance(setDate(undated, meetingDate)).step).toBe('pending')
})

test('only real calendar dates from the meeting day onward are accepted', () => {
  for (const date of [beforeMeeting, '2027-02-29', '2027-13-01', '2027-1-2', '2027-01-02T00:00Z', '']) {
    expect(setDate(initialState, date)).toEqual(initialState)
  }
  expect(setDate(initialState, '2028-02-29').date).toBe('2028-02-29')
})

test('reset restores the selected scenario and only changing scenarios discards progress on selection', () => {
  const poster = reducer(advance(initialState), { type: 'select', index: 1 })
  expect(workspaceFor(poster)).toMatchObject({ task: scenarios[1].task, status: 'Черновик' })
  expect(poster.date).toBe(thuDate)
  expect(reducer(poster, { type: 'back' })).toEqual(poster)
  const published = advance(setDate(poster, laterDate))
  for (const index of [1, -1, 4, 0.5]) {
    expect(reducer(published, { type: 'select', index })).toEqual(published)
  }
  expect(reducer(published, { type: 'reset' })).toEqual(poster)
})


test('the team view follows the selected example and edits without rewriting the transcript', () => {
  for (const [index, scene] of scenarios.entries()) {
    const draft = reducer(initialState, { type: 'select', index })
    const original = workspaceFor(draft)
    expect(original).toMatchObject({ task: scene.task, owner: scene.name, quote: scene.quote, status: scene.date ? 'Черновик' : 'Требует уточнения' })
    if (!scene.date) expect(original.day).toBe('Без срока')
    const edited = workspaceFor(setDate(draft, '2027-01-03'))
    expect(edited.day).toMatch(/3 января 2027/)
    expect(edited.quote).toBe(scene.quote)
    expect(workspaceFor(draft)).toEqual(original)
  }
})

test('the summary reacts to acceptance, completion, reopening and reset', () => {
  let state = initialState
  for (const [status, awaiting, upcoming] of [
    ['Черновик', 1, 1], ['Ожидает принятия', 2, 1], ['К работе', 1, 2],
    ['В работе', 1, 2], ['Готово', 1, 1], ['В работе', 1, 2],
  ]) {
    expect(workspaceFor(state)).toMatchObject({ status, awaiting, upcoming })
    state = advance(state)
  }
  expect(workspaceFor(reducer(state, { type: 'reset' }))).toEqual(workspaceFor(initialState))
  expect(workspaceFor(advance(advance(setDate(initialState, '2027-02-20')))).upcoming).toBe(1)
})
