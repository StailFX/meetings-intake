const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')
const board = require('../fixtures/team_board_sample.json')
const sample = require('../fixtures/agenda_sample.json')

const source = fs.readFileSync(path.join(__dirname, '../src/agendaModel.ts'), 'utf8')
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const model = {}
vm.runInNewContext(compiled, { exports: model })

const items = sample.items.map((item) => ({
  ...item, lead: item.lead ?? '', minutes: String(item.minutes),
}))
const agenda = {
  ...sample, items, teamId: board.teamId, budgetMinutes: '20', id: 'test', revision: 1,
}

test('fixture order, totals, and export match the acceptance scenario', () => {
  const reordered = model.moveTopic(items, 'i2', -1)
  expect(Array.from(reordered, (item) => item.id)).toEqual(sample.expected.afterReorder)
  expect(model.totalMinutes(reordered)).toBe(sample.expected.totalMinutes)

  const changed = reordered.map((item) => item.id === 'i2' ? { ...item, minutes: '12' } : item)
  const total = model.totalMinutes(changed)
  expect(total).toBe(sample.expected.afterAddingFiveMinutes.totalMinutes)
  expect(total - Number(agenda.budgetMinutes)).toBe(sample.expected.afterAddingFiveMinutes.overBy)
  expect(model.agendaText({ ...agenda, items: changed })).toContain('Дата: 14.12.2026\n\n1. Решить, кто проверит договор')
  expect(model.agendaText({ ...agenda, items: changed })).toMatch(/Всего: 25 мин$/)
})

test('followup selects only open questions, never tasks or stale IDs', () => {
  const sources = model.listAgendaSources(board)
  expect(model.linkedQuestion(sources, 'q1').ref.id).toBe('q1')
  expect(model.linkedQuestion(sources, 't1')).toBeUndefined()
  expect(model.linkedQuestion(sources, 'missing')).toBeUndefined()
})

test('the picker only offers eligible sources without changing their status', () => {
  const sources = model.listAgendaSources(board)
  expect(Array.from(sources, (source) => source.ref.id)).toEqual(['q1', 't1', 't2', 't3', 't4'])
  expect(board.questions.find((item) => item.id === 'q1').status).toBe('open')
  expect(board.tasks.find((item) => item.id === 't2').status).toBe('in_progress')
})

test('duplicate sources and invalid durations are rejected; manual agendas are allowed', () => {
  expect(model.validationError({ ...agenda, items: [items[2]] })).toBe('')
  expect(model.validationError({ ...agenda, items: [items[0], { ...items[0], id: 'dup' }] })).toMatch(/один раз/)
  expect(model.validationError({ ...agenda, items: [{ ...items[0], minutes: '0' }] })).toMatch(/больше нуля/)
  expect(model.moveTopic(items, 'i1', -1)).toBe(items)
})

test('agenda validation rejects impossible or non-canonical calendar dates', () => {
  for (const date of ['2026-02-29', '2026-04-31', '2026-13-01', '2026-1-01', '0000-01-01']) {
    expect(model.validationError({ ...agenda, date })).toMatch(/дат/)
  }
  expect(model.validationError({ ...agenda, date: '2028-02-29' })).toBe('')
})

test('unknown task states are not treated as actionable agenda sources', () => {
  const unavailable = { ...board.tasks[0], id: 'unknown', status: 'cancelled' }
  const sources = model.listAgendaSources({ ...board, tasks: [unavailable, ...board.tasks] })
  expect(Array.from(sources, (source) => source.ref.id)).not.toContain('unknown')
})

test('linkedTask selects actionable tasks and ignores questions or missing IDs', () => {
  const sources = model.listAgendaSources(board)
  expect(model.linkedTask(sources, 't1').ref).toEqual({ kind: 'task', id: 't1', meetingId: 'm1' })
  expect(model.linkedTask(sources, 'q1')).toBeUndefined()
  expect(model.linkedTask(sources, 'missing')).toBeUndefined()
})
