const { loadTsx } = require('./load-tsx.cjs')
const { addDays, meetingDate, nextWeekday } = loadTsx('landing/dates.ts')
const { scenarios } = loadTsx('landing/scenarios.ts')
const { initialState, reducer } = loadTsx('landing/demoState.ts')

const advance = (state) => reducer(state, { type: 'advance', from: state.step })
const setDate = (state, date) => reducer(state, { type: 'setDate', date })

const wedDate = nextWeekday(meetingDate, 3)
const thuDate = nextWeekday(meetingDate, 4)
const friDate = nextWeekday(meetingDate, 5)
const beforeMeeting = addDays(meetingDate, -1)
const laterDate = addDays(meetingDate, 5)

test('quote segments follow speech order and match the three recordings and one text example', () => {
  expect(scenarios.map(({ label, quote, date, audio }) => [label, quote, date, audio])).toEqual([
    ['Смета', 'Анна, к среде подготовь смету на запуск.', wedDate, 'estimate'],
    ['Афиша', 'Олег, пришли макет афиши в четверг.', thuDate, 'poster'],
    ['Анонс', 'Лена, в пятницу опубликуй анонс.', friDate, 'launch'],
    ['Без срока', 'Олег, запроси у клиента исходники баннеров.', null, null],
  ])
  expect(new Date(`${wedDate}T00:00:00Z`).getUTCDay()).toBe(3)
  expect(new Date(`${thuDate}T00:00:00Z`).getUTCDay()).toBe(4)
  expect(new Date(`${friDate}T00:00:00Z`).getUTCDay()).toBe(5)
  expect(nextWeekday('2026-12-18', 3)).toBe('2026-12-23')
  for (const { parts, quote, name } of scenarios) {
    expect(parts.map(part => part.text).join('')).toBe(quote)
    expect(parts[0]).toEqual({ kind: 'name', text: name })
  }
  expect(scenarios.map(({ parts }) => parts.find(part => part.kind === 'date')?.text))
    .toEqual(['к среде', 'в четверг', 'в пятницу', undefined])
})

test('an edited date stays local through publication, completion, reopening and undo', () => {
  expect(initialState).toEqual({ index: 0, date: wedDate, step: 'draft', history: [] })
  const draft = setDate(initialState, thuDate)
  let state = draft
  for (const step of ['pending', 'todo', 'in_progress', 'done', 'in_progress']) {
    const previous = state
    state = advance(previous)
    expect(state.step).toBe(step)
    expect(state.date).toBe(thuDate)
    expect(setDate(state, null)).toBe(state)
    expect(reducer(state, { type: 'advance', from: previous.step })).toBe(state)
    expect(reducer(state, { type: 'back' })).toEqual(previous)
  }
  for (let i = 0; i < 5; i++) state = reducer(state, { type: 'back' })
  expect(state).toEqual(draft)
  expect(reducer(state, { type: 'back' })).toBe(state)
  expect(scenarios[0].date).toBe(wedDate)
})

test('publication requires a date even if the scenario originally had one', () => {
  const cleared = setDate(initialState, null)
  expect(cleared.date).toBeNull()
  expect(advance(cleared)).toBe(cleared)
  const undated = reducer(initialState, { type: 'select', index: 3 })
  expect(advance(undated)).toBe(undated)
  expect(advance(setDate(undated, meetingDate)).step).toBe('pending')
})

test('only real calendar dates from the meeting day onward are accepted', () => {
  for (const date of [beforeMeeting, '2027-02-29', '2027-13-01', '2027-1-2', '2027-01-02T00:00Z', '']) {
    expect(setDate(initialState, date)).toBe(initialState)
  }
  expect(setDate(initialState, '2028-02-29').date).toBe('2028-02-29')
})

test('reset restores the selected scenario and only changing scenarios discards progress on selection', () => {
  const poster = reducer(advance(initialState), { type: 'select', index: 1 })
  expect(poster).toEqual({ index: 1, date: thuDate, step: 'draft', history: [] })
  const published = advance(setDate(poster, laterDate))
  for (const index of [1, -1, 4, 0.5]) {
    expect(reducer(published, { type: 'select', index })).toBe(published)
  }
  expect(reducer(published, { type: 'reset' })).toEqual(poster)
})

const { workspaceFor } = loadTsx('landing/workspaceExample.ts')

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
