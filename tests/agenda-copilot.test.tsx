/** @jest-environment jsdom */
import { act, fireEvent, render, screen } from '@testing-library/react'
import AgendaScreen, { type AgendaCache, type AgendaHostServices } from '../src/AgendaScreen'
import { randomUUID } from 'node:crypto'
import { AgendaConflict } from '../src/agendaConflict'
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

function makeServices(overrides: Partial<AgendaHostServices> = {}) {
  const suggestAgenda = jest.fn<Promise<AgendaSuggestion>, [AgendaSuggestCommand]>()
  const saveAgenda = jest.fn(
    async (draft: Agenda, revision: number) => ({ ...draft, id: draft.revision ? draft.id : 'saved 1', revision: revision + 1 }),
  )
  const services: AgendaHostServices = {
    suggestAgenda,
    saveAgenda,
    listAgendas: async () => [],
    getAgenda: async () => undefined,
    listMeetings: async () => [],
    listTasks: async () => [],
    listQuestions: async () => [],
    ...overrides,
  }
  return { services, suggestAgenda, saveAgenda }
}

function openEditor(aiParseEnabled = true, overrides: Partial<AgendaHostServices> = {}) {
  const ctx = makeServices(overrides)
  render(<AgendaScreen id="new" host={{ embedded: true, services: ctx.services, aiParseEnabled }} />)
  return ctx
}

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name }))
}

function edit(name: RegExp, value: string) {
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })
}

const suggest = 'Собрать черновик повестки'

afterEach(() => {
  configureRelease(false)
})

test('suggesting combines manual topics, deduplicates fallback refs, and stops below 5 remaining minutes', async () => {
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
})

test.each(['/meetings-intake', '/les'])('saving under %s keeps the host prefix, preserves history.state, and omits suggestion reasons', async prefix => {
  configureRelease(true)
  history.replaceState({ replicaShellIndex: 3 }, '', prefix + '#/agendas/new')
  const { suggestAgenda, saveAgenda } = openEditor()
  suggestAgenda.mockResolvedValueOnce(suggestion)

  click('Добавить свою тему')
  edit(/^Тема/, 'Мои вопросы')
  click(suggest)
  await screen.findByText('Просроченное поручение.')
  edit(/^Название/, 'Моя повестка')

  click('Сохранить повестку')
  await screen.findByText('Повестка сохранена.')
  expect(saveAgenda).toHaveBeenCalledTimes(1)
  const [draft, revision] = saveAgenda.mock.calls[0]
  expect(revision).toBe(0)
  expect(draft.title).toBe('Моя повестка')
  expect(draft.items.map(item => item.title)).toEqual(['Мои вопросы', 'Запуск'])
  for (const item of draft.items) expect(item).not.toHaveProperty('reason')
  expect(screen.queryByText('Просроченное поручение.')).toBeNull()
  expect(location.pathname + location.hash).toBe(prefix + '#/agendas/saved%201')
  expect(history.state).toEqual({ replicaShellIndex: 3 })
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
  const { services } = makeServices({
    saveAgenda,
    patchAgenda,
    listMeetings: async () => [{ id: task.meetingId, title: 'Планёрка' }],
    listTasks: async () => [{
      id: task.id, meetingId: task.meetingId, title: 'Подготовить смету', assignee: 'Анна', status: 'todo',
    }],
  })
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

test('toggleArchive preserves unsaved draft edits while updating archived state and revision', async () => {
  const saved: Agenda = {
    id: 'ag-edit',
    teamId: 'team-1',
    revision: 1,
    title: 'Исходное название',
    date: '2026-12-18',
    budgetMinutes: '20',
    items: [{ id: 'i1', title: 'Исходная тема', lead: 'Анна', minutes: '10', ref: null }],
  }
  const patchAgenda = jest.fn(async (_id: string, patch: { archived?: boolean }) => ({
    ...saved,
    archived: patch.archived,
    revision: 2,
  }))
  const saveAgenda = jest.fn(async (draft: Agenda, expectedRevision: number) => ({
    ...draft,
    revision: expectedRevision + 1,
  }))
  const { services } = makeServices({
    getAgenda: async () => saved,
    patchAgenda,
    saveAgenda,
  })
  render(<AgendaScreen id={saved.id} host={{ embedded: true, services }} />)
  await screen.findByDisplayValue('Исходное название')

  edit(/^Название/, 'Несохранённое название')
  edit(/^Тема/, 'Несохранённая тема')

  click('В архив')
  await screen.findByText('Повестка перенесена в архив.')
  expect(screen.getByDisplayValue('Несохранённое название')).toBeTruthy()
  expect(screen.getByDisplayValue('Несохранённая тема')).toBeTruthy()

  click('Сохранить повестку')
  await screen.findByText('Повестка сохранена.')
  expect(saveAgenda).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Несохранённое название', archived: true }),
    2,
  )
})

test('OpenAgenda removes missing cached agendas and surfaces revocation errors', async () => {
  const cachedAgenda: Agenda = {
    id: 'ag-gone',
    teamId: 'team-1',
    revision: 1,
    title: 'Удалённая повестка',
    date: '2026-12-18',
    budgetMinutes: '20',
    items: [],
  }
  const cache: AgendaCache = { agendas: [cachedAgenda], loadedAt: Date.now() }
  const { services } = makeServices({
    getAgenda: async () => undefined,
  })
  render(<AgendaScreen id="ag-gone" host={{ embedded: true, services, cache }} />)
  expect((await screen.findByRole('alert')).textContent).toContain('Эта повестка не найдена.')
  expect(cache.agendas).toEqual([])

  const cache2: AgendaCache = { agendas: [{ ...cachedAgenda, id: 'ag-403' }], loadedAt: Date.now() }
  const { services: deniedServices } = makeServices({
    getAgenda: async () => {
      throw Object.assign(new Error('Нет доступа к повестке'), { status: 403 })
    },
  })
  render(<AgendaScreen id="ag-403" host={{ embedded: true, services: deniedServices, cache: cache2 }} />)
  expect((await screen.findByText('Нет доступа к повестке')).getAttribute('role')).toBe('alert')
  expect(cache2.agendas).toBeUndefined()
})

test('OpenAgenda syncs newer revisions and resets cleanly when services/cache change on team switch', async () => {
  const rev1: Agenda = {
    id: 'ag-1',
    teamId: 'team-a',
    revision: 1,
    title: 'Старая версия',
    date: '2026-12-18',
    budgetMinutes: '20',
    items: [],
  }
  const rev2: Agenda = { ...rev1, revision: 2, title: 'Свежая версия' }
  const cacheA: AgendaCache = { agendas: [rev1], loadedAt: Date.now() }
  const { services: servicesA } = makeServices({
    getAgenda: async () => rev2,
  })
  const { rerender } = render(<AgendaScreen id="ag-1" host={{ embedded: true, services: servicesA, cache: cacheA }} />)
  await screen.findByDisplayValue('Свежая версия')

  const teamBAgenda: Agenda = { ...rev1, teamId: 'team-b', revision: 1, title: 'Повестка команды Б' }
  const cacheB: AgendaCache = {}
  const { services: servicesB } = makeServices({
    getAgenda: async () => teamBAgenda,
  })
  rerender(<AgendaScreen id="ag-1" host={{ embedded: true, services: servicesB, cache: cacheB }} />)
  await screen.findByDisplayValue('Повестка команды Б')
  expect(screen.queryByDisplayValue('Свежая версия')).toBeNull()
})

test('empty archive view keeps the active/archive filter toggle visible so the user is never stranded', async () => {
  let listener: (() => void) | undefined
  let current: Agenda[] = [
    { id: 'ag-a', teamId: 't', revision: 1, title: 'Активная', date: '2026-12-18', budgetMinutes: '20', items: [] },
    { id: 'ag-b', teamId: 't', revision: 1, title: 'Архивная', date: '2026-12-10', budgetMinutes: '20', archived: true, items: [] },
  ]
  const { services } = makeServices({
    listAgendas: async () => current,
    subscribe: (entity, fn) => {
      if (entity === 'agenda') listener = fn
      return () => {}
    },
  })
  render(<AgendaScreen host={{ embedded: true, services }} />)
  await screen.findByText('Активная')
  fireEvent.click(screen.getByRole('button', { name: /Архив \(1\)/ }))
  await screen.findByText('Архивная')

  current = [{ ...current[0] }, { ...current[1], archived: false }]
  await act(async () => { listener?.() })
  await screen.findByText('В архиве пока нет повесток.')

  const activeToggle = screen.getByRole('button', { name: /Активные \(2\)/ })
  fireEvent.click(activeToggle)
  await screen.findByText('Активная')
})

test('AgendaConflict 409 disables save until reload and submit is blocked while suggesting', async () => {
  let resolveSuggest!: (value: AgendaSuggestion) => void
  const pendingSuggest = new Promise<AgendaSuggestion>((resolve) => { resolveSuggest = resolve })
  const savedOnServer: Agenda = {
    id: 'ag-conflict',
    teamId: 'team-1',
    revision: 2,
    title: 'Серверная версия',
    date: '2026-12-18',
    budgetMinutes: '25',
    items: [],
  }
  const initial: Agenda = {
    ...savedOnServer,
    revision: 1,
    title: 'Локальная версия',
  }
  const saveAgenda = jest.fn().mockRejectedValueOnce(
    new AgendaConflict('В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.'),
  )
  const getAgenda = jest.fn()
    .mockResolvedValueOnce(initial)
    .mockResolvedValueOnce(savedOnServer)
  const suggestAgenda = jest.fn().mockReturnValueOnce(pendingSuggest)
  const { services } = makeServices({ saveAgenda, getAgenda, suggestAgenda })

  render(<AgendaScreen id={initial.id} host={{ embedded: true, services }} />)
  await screen.findByDisplayValue('Локальная версия')

  click(suggest)
  const submitButton = screen.getByRole('button', { name: 'Сохранить повестку' })
  expect(submitButton.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(submitButton)
  expect(saveAgenda).not.toHaveBeenCalled()

  await act(async () => { resolveSuggest(suggestion) })
  await screen.findByDisplayValue('Запуск')
  expect(submitButton.getAttribute('aria-disabled')).toBeNull()

  click('Сохранить повестку')
  await screen.findByText(/более новая версия/)
  expect(submitButton.getAttribute('aria-disabled')).toBe('true')
  fireEvent.click(submitButton)
  expect(saveAgenda).toHaveBeenCalledTimes(1)

  click('Загрузить сохранённую версию')
  await screen.findByDisplayValue('Серверная версия')
  expect(submitButton.getAttribute('aria-disabled')).toBeNull()
})
