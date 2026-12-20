/** @jest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react'
import AgendaScreen, { type AgendaHostServices } from '../src/AgendaScreen'
import { randomUUID } from 'node:crypto'
import type { Agenda } from '../src/agendaModel'
import type { AgendaSuggestCommand, AgendaSuggestion } from '../src/apiClient'
import { configureRelease } from '../src/releaseRuntime'

Object.defineProperty(crypto, 'randomUUID', { value: randomUUID })

const task = { kind: 'task', id: 't1', meetingId: 'm1' } as const
const suggestion: AgendaSuggestion = {
  title: 'Планёрка',
  mode: 'live',
  items: [{ title: 'Запуск', lead: 'Олег', minutes: 8, ref: task, reason: 'Просроченное поручение.' }],
}

function openEditor(aiParseEnabled = true) {
  const suggestAgenda = jest.fn<Promise<AgendaSuggestion>, [AgendaSuggestCommand]>()
  const saveAgenda = jest.fn(
    async (draft: Agenda, revision: number) => ({ ...draft, id: 'saved 1', revision: revision + 1 }),
  )
  const services: AgendaHostServices = {
    suggestAgenda, saveAgenda,
    listAgendas: async () => [],
    getAgenda: async () => undefined,
    listMeetings: async () => [],
    listTasks: async () => [],
    listQuestions: async () => [],
  }
  render(<AgendaScreen id="new" host={{ embedded: true, services, aiParseEnabled }} />)
  return { suggestAgenda, saveAgenda }
}

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function edit(name: RegExp, value: string) {
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
}

const suggest = 'Собрать черновик повестки'

test.each(['/meetings-intake', '/les'])('saving under %s keeps the host prefix and omits suggestion reasons', async prefix => {
  configureRelease(true)
  history.replaceState(null, '', prefix + '#/agendas/new')
  const { suggestAgenda, saveAgenda } = openEditor()
  suggestAgenda.mockResolvedValueOnce(suggestion).mockResolvedValueOnce({
    ...suggestion,
    mode: 'fallback',
    fallbackReason: 'Собрано по приоритетам команды.',
    items: [...suggestion.items, { title: 'Итоги', lead: '', minutes: 7, ref: null, reason: '' }],
  })
  click('Добавить свою тему')
  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /^Тема/ }))
  edit(/^Тема/, 'Мои вопросы')
  click(suggest)
  await screen.findByText('Просроченное поручение.')
  expect(suggestAgenda).toHaveBeenCalledWith(expect.objectContaining({ mode: 'live', budgetMinutes: 15, excludeRefs: [] }))
  screen.getByDisplayValue('Планёрка')
  edit(/^Название/, 'Моя повестка')
  click(suggest)
  await screen.findByText('Собрано по приоритетам команды.')
  expect(suggestAgenda).toHaveBeenLastCalledWith(expect.objectContaining({
    budgetMinutes: 7, excludeRefs: [task], title: 'Моя повестка',
  }))
  const topics = screen.getAllByRole<HTMLInputElement>('textbox', { name: /^Тема/ })
  expect(topics.map(field => field.value)).toEqual(['Мои вопросы', 'Запуск', 'Итоги'])
  click(suggest)
  screen.getByText(/меньше 5 минут/)
  expect(suggestAgenda).toHaveBeenCalledTimes(2)
  expect(saveAgenda).not.toHaveBeenCalled()

  click('Сохранить повестку')
  await screen.findByText('Повестка сохранена.')
  expect(saveAgenda).toHaveBeenCalledTimes(1)
  const [draft, revision] = saveAgenda.mock.calls[0]
  expect(revision).toBe(0)
  expect(draft.title).toBe('Моя повестка')
  expect(draft.items.map(item => item.title)).toEqual(['Мои вопросы', 'Запуск', 'Итоги'])
  for (const item of draft.items) expect(item).not.toHaveProperty('reason')
  expect(screen.queryByText('Просроченное поручение.')).toBeNull()
  expect(location.pathname + location.hash).toBe(prefix + '#/agendas/saved%201')
})

test('manual mode requests team priorities and explains that automatic analysis is off', async () => {
  const { suggestAgenda } = openEditor(false)
  suggestAgenda.mockResolvedValue({ ...suggestion, mode: 'manual' })
  click(suggest)
  await screen.findByText(/авторазбор отключён/)
  expect(suggestAgenda).toHaveBeenCalledWith(expect.objectContaining({ mode: 'manual' }))
  screen.getByDisplayValue('Запуск')
})

test('a failed suggestion leaves manual topics editable and caps the request at 480 minutes', async () => {
  const { suggestAgenda, saveAgenda } = openEditor()
  suggestAgenda.mockRejectedValue(new Error('Сервис временно перегружен'))
  click('Добавить свою тему')
  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /^Тема/ }))
  edit(/^Тема/, 'Мои вопросы')
  edit(/^Бюджет, мин/, '600')
  click(suggest)
  expect((await screen.findByRole('alert')).textContent).toContain('Сервис временно перегружен')
  expect(suggestAgenda).toHaveBeenCalledWith(expect.objectContaining({ budgetMinutes: 480 }))
  screen.getByDisplayValue('Мои вопросы')
  edit(/^Тема/, 'Исправленные вопросы')
  screen.getByDisplayValue('Исправленные вопросы')
  expect(saveAgenda).not.toHaveBeenCalled()
})

test('a task prefills the agenda, which can be used to start a meeting and archived after saving', async () => {
  const navigate = jest.fn<void, [string]>()
  const saveAgenda = jest.fn(async (draft: Agenda) => ({ ...draft, id: 'ag-42', revision: 1 }))
  const patchAgenda = jest.fn(async (id: string, patch: { archived?: boolean }) => ({
    ...saveAgenda.mock.calls[0][0], id, ...patch, revision: 2,
  }))
  const services: AgendaHostServices = {
    saveAgenda, patchAgenda,
    listAgendas: async () => [],
    getAgenda: async () => undefined,
    listMeetings: async () => [{ id: task.meetingId, title: 'Планёрка' }],
    listTasks: async () => [{
      id: task.id, meetingId: task.meetingId, title: 'Подготовить смету', assignee: 'Анна', status: 'todo',
    }],
    listQuestions: async () => [],
  }
  render(<AgendaScreen id="new" host={{ embedded: true, taskId: task.id, navigate, services }} />)
  await screen.findByDisplayValue('Подготовить смету')
  screen.getByDisplayValue('Анна')
  edit(/^Название/, 'Синхронизация команды')
  click('Сохранить повестку')
  await screen.findByText('Повестка сохранена.')
  const [submitted] = saveAgenda.mock.calls[0]
  expect(submitted.items).toMatchObject([{ title: 'Подготовить смету', lead: 'Анна', ref: task }])

  click('Провести встречу по повестке')
  const target = new URL(navigate.mock.calls[0][0], location.origin)
  expect(target.pathname).toBe('/meetings')
  expect(Object.fromEntries(target.searchParams)).toMatchObject({
    agendaId: 'ag-42', title: 'Синхронизация команды', participants: 'Анна', date: submitted.date,
  })

  click('В архив')
  await screen.findByText('Повестка перенесена в архив.')
  expect(patchAgenda).toHaveBeenCalledWith('ag-42', { archived: true })
  screen.getByRole('button', { name: 'Восстановить из архива' })
})
