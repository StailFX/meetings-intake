/** @jest-environment jsdom */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { notifyEntity, type SourcePayload } from '../src/apiClient'
import { createSandboxServices } from '../src/sandboxServices'
import { SourcesScreen } from '../src/SourcesScreen'

const transcript: SourcePayload = {
  meeting: {
    id: 'm1', sourceRevisionId: 'r1', title: 'Пилот', runId: null,
    meetingDate: '2026-12-12', timeZone: 'Europe/Moscow', participants: ['Анна', 'Олег'], mode: null,
  },
  segmentId: null,
  segments: [
    { id: 'r1:s1', speaker: 'анна', text: 'Обсудили договор' },
    { id: 'r1:s2', speaker: 'Гость', text: 'Проверим сроки' },
  ],
  linkedTasks: [],
  linkedQuestions: [{ id: 'q1', meetingId: 'm1', text: 'Кто утвердит смету?', status: 'open', revision: 1 }],
}

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

test('a failed background refresh keeps the transcript until access is revoked', async () => {
  const services = createSandboxServices()
  jest.spyOn(services, 'getSource')
    .mockResolvedValueOnce(transcript)
    .mockRejectedValueOnce(Object.assign(new Error('Временный сбой'), { status: 503 }))
    .mockRejectedValueOnce(Object.assign(new Error('Нет доступа'), { status: 403 }))

  render(<SourcesScreen listPath="/sources" writable={false} followupEnabled={false}
    meetingId="m1" services={services} navigate={jest.fn()} />)
  const text = transcript.segments[0].text
  await screen.findByText(text)
  act(() => notifyEntity('task'))
  await screen.findByText('Временный сбой')
  expect(screen.getByText(text)).toBeTruthy()
  act(() => notifyEntity('task'))
  await screen.findByText('Нет доступа')
  expect(screen.queryByText(text)).toBeNull()
  expect(screen.queryByRole('heading', { name: transcript.meeting.title })).toBeNull()
})

test('+ Поручение and + Вопрос errors render inside the modal dialog and clear on close', async () => {
  const services = createSandboxServices()
  jest.spyOn(services, 'getSource').mockResolvedValue(transcript)
  jest.spyOn(services, 'createTask').mockRejectedValueOnce(new Error('Недостаточно прав для создания'))
  jest.spyOn(services, 'createQuestion').mockRejectedValueOnce(new Error('Вопрос не сохранён'))

  render(<SourcesScreen listPath="/sources" writable canContribute followupEnabled
    meetingId="m1" services={services} navigate={jest.fn()} />)
  await screen.findByText('Обсудили договор')

  fireEvent.click(screen.getAllByRole('button', { name: '+ Поручение' })[0])
  const taskDialog = await screen.findByRole('dialog', { name: 'Создать поручение из реплики' })
  fireEvent.change(within(taskDialog).getByRole('textbox', { name: /Формулировка поручения/ }), {
    target: { value: 'Проверить договор' },
  })
  fireEvent.click(within(taskDialog).getByRole('button', { name: 'Создать поручение' }))

  expect((await within(taskDialog).findByRole('alert')).textContent).toContain('Недостаточно прав для создания')
  expect(screen.queryByText('Не удалось обновить реплики')).toBeNull()

  fireEvent.click(within(taskDialog).getByRole('button', { name: 'Отмена' }))
  expect(screen.queryByRole('dialog')).toBeNull()

  fireEvent.click(screen.getAllByRole('button', { name: '+ Вопрос' })[0])
  const questionDialog = await screen.findByRole('dialog', { name: 'Добавить открытый вопрос из реплики' })
  expect(within(questionDialog).queryByRole('alert')).toBeNull()
  fireEvent.change(within(questionDialog).getByRole('textbox', { name: /Формулировка вопроса/ }), {
    target: { value: 'Когда финал?' },
  })
  fireEvent.click(within(questionDialog).getByRole('button', { name: 'Добавить вопрос' }))
  expect((await within(questionDialog).findByRole('alert')).textContent).toContain('Вопрос не сохранён')
})

test('global search error renders an alert instead of claiming no segments were found', async () => {
  jest.useFakeTimers()
  const services = createSandboxServices()
  jest.spyOn(services, 'listSourceMeetings').mockResolvedValue([
    {
      id: 'm1', runId: null, mode: null, title: 'Пилот', meetingDate: '2026-12-12',
      timeZone: 'Europe/Moscow', participants: ['Анна'], phase: 'imported',
      segmentCount: 2, actionCount: 0, publishedCount: 0, questionCount: 0,
    },
  ])
  jest.spyOn(services, 'searchSources').mockRejectedValueOnce(new Error('Поиск временно недоступен'))

  render(<SourcesScreen listPath="/sources" writable followupEnabled services={services} navigate={jest.fn()} />)
  await screen.findByRole('heading', { name: 'Пилот' })

  fireEvent.change(screen.getByRole('searchbox', { name: /Поиск по всем расшифровкам/ }), {
    target: { value: 'договор' },
  })
  await act(async () => { await jest.advanceTimersByTimeAsync(250) })

  expect((await screen.findByRole('alert')).textContent).toContain('Поиск временно недоступен')
  expect(screen.queryByText(/реплик не найдено/)).toBeNull()
})

test('speaker prefill matches participants case-insensitively and preserves unmatched speakers', async () => {
  const services = createSandboxServices()
  jest.spyOn(services, 'getSource').mockResolvedValue(transcript)
  const createTask = jest.spyOn(services, 'createTask').mockResolvedValue({
    id: 't-new', meetingId: 'm1', title: 'Смета', status: 'todo', revision: 1,
  })

  render(<SourcesScreen listPath="/sources" writable canContribute followupEnabled={false}
    meetingId="m1" services={services} navigate={jest.fn()} />)
  await screen.findByText('Обсудили договор')

  // Linked question renders without an anchor when followup is disabled.
  expect(screen.getByText('Кто утвердит смету?')).toBeTruthy()
  expect(screen.queryByRole('link', { name: /Кто утвердит смету/ })).toBeNull()

  // First segment has speaker 'анна' -> canonical 'Анна' from meeting.participants.
  fireEvent.click(screen.getAllByRole('button', { name: '+ Поручение' })[0])
  let dialog = await screen.findByRole('dialog', { name: 'Создать поручение из реплики' })
  expect(within(dialog).getByRole('combobox', { name: 'Исполнитель' }).textContent).toContain('Анна')
  fireEvent.change(within(dialog).getByRole('textbox', { name: /Формулировка поручения/ }), {
    target: { value: 'Проверить договор' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Создать поручение' }))
  await act(async () => {})
  expect(createTask).toHaveBeenCalledWith(expect.objectContaining({ assignee: 'Анна' }))

  // Second segment has unmatched speaker 'Гость' -> kept as valid Select option.
  fireEvent.click(screen.getAllByRole('button', { name: '+ Поручение' })[1])
  dialog = await screen.findByRole('dialog', { name: 'Создать поручение из реплики' })
  expect(within(dialog).getByRole('combobox', { name: 'Исполнитель' }).textContent).toContain('Гость')
})

test('rapid meetingId switch discards a late response from the previous meeting', async () => {
  const services = createSandboxServices()
  let resolveFirst!: (payload: SourcePayload) => void
  const secondPayload: SourcePayload = {
    ...transcript,
    meeting: { ...transcript.meeting, id: 'm2', title: 'Актуальная встреча' },
    segments: [{ id: 'r2:s1', speaker: 'Олег', text: 'Актуальная реплика' }],
  }
  jest.spyOn(services, 'getSource')
    .mockImplementationOnce(() => new Promise<SourcePayload>((r) => { resolveFirst = r }))
    .mockResolvedValueOnce(secondPayload)

  const view = render(
    <SourcesScreen listPath="/sources" writable={false} followupEnabled={false} meetingId="m1" services={services} navigate={jest.fn()} />,
  )
  view.rerender(
    <SourcesScreen listPath="/sources" writable={false} followupEnabled={false} meetingId="m2" services={services} navigate={jest.fn()} />,
  )
  expect(await screen.findByText('Актуальная реплика')).toBeTruthy()

  // Resolving stale m1 late must NOT replace m2 on screen.
  await act(async () => { resolveFirst(transcript) })
  expect(screen.getByText('Актуальная реплика')).toBeTruthy()
  expect(screen.queryByText('Обсудили договор')).toBeNull()
})
