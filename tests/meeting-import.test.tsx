/** @jest-environment jsdom */
import * as audioApi from '../src/audioApi'
import * as client from '../src/apiClient'
import { randomUUID } from 'node:crypto'
import { TextEncoder } from 'node:util'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import MeetingImportScreen from '../src/MeetingImportScreen'
import * as api from '../src/meetingApi'
import { parseText } from '../src/transcriptImport'
import type { SavedMeeting } from '../src/meetingStorage'

Object.assign(globalThis, { TextEncoder })
Object.defineProperty(crypto, 'randomUUID', { value: randomUUID })

beforeEach(() => {
  jest.spyOn(audioApi, 'list').mockResolvedValue([])
  jest.spyOn(client, 'apiJson').mockResolvedValue({ members: [] })
})

afterEach(() => {
  jest.restoreAllMocks()
})

const meeting: SavedMeeting = {
  id: 'm1', revision: 1, sourceRevisionId: 's1',
  title: 'Планёрка', participants: ['Анна'],
  meetingDate: '2026-02-02', timeZone: 'Europe/Moscow',
  createdAt: '2026-02-02T10:00:00Z', updatedAt: '2026-02-02T10:00:00Z',
  transcript: parseText('Анна: Проверю смету к пятнице.'),
}

const prepare = 'Подготовить черновик протокола'

async function startProtocol() {
  jest.spyOn(api.sharedMeetings, 'get').mockResolvedValue(meeting)
  let resolve!: (href: string) => void
  let reject!: (error: Error) => void
  const stream = new Promise<string>((done, fail) => { resolve = done; reject = fail })
  const request = jest.spyOn(api, 'protocolHref').mockReturnValueOnce(stream)
  const navigate = jest.fn()
  const view = render(<MeetingImportScreen shared meetingId={meeting.id} navigate={navigate} />)
  fireEvent.click(await screen.findByRole('button', { name: prepare }))
  expect(request).toHaveBeenCalledTimes(1)
  const report = request.mock.calls[0][5]
  const signal = request.mock.calls[0][6]
  if (!report) throw new Error('Missing stream progress callback')
  const progress = (event: api.RunProgressEvent) => act(() => report(event))
  return { progress, resolve, reject, navigate, request, signal, unmount: view.unmount }
}

test('live analysis localizes the time zone, reports progress and opens the completed protocol', async () => {
  const { progress, resolve, navigate } = await startProtocol()
  screen.getByText(/Москва/)
  expect(screen.queryByText(/Europe\/Moscow/)).toBeNull()
  screen.getByText(/Подготавливаем протокол/)
  progress({ stage: 'plan', chunks: 2 })
  screen.getByText(/Подготовлено фрагментов: 2/)
  progress({ stage: 'chunk_start', chunk: 1, total: 2 })
  screen.getByText(/Разбираем фрагмент 1 из 2/)
  progress({ stage: 'chunk_repair', chunk: 1, total: 2 })
  screen.getByText(/Уточняем привязку цитат/)
  progress({ stage: 'chunk_done', chunk: 1, total: 2, completed: 1 })
  screen.getByText(/Готово фрагментов: 1 из 2/)
  const completed = screen.getByRole('progressbar').getAttribute('aria-valuenow')
  expect(Number(completed)).toBeGreaterThan(0)
  progress({ stage: 'chunk_start', chunk: 2, total: 2 })
  expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe(completed)
  progress({ stage: 'finalize', chunks: 2 })
  screen.getByText(/Сверяем поручения с доской команды/)
  const finalizing = Number(screen.getByRole('progressbar').getAttribute('aria-valuenow'))
  expect(finalizing).toBeGreaterThan(Number(completed))
  expect(finalizing).toBeLessThan(100)

  await act(async () => { resolve('/protocols/run-1') })
  const link = await screen.findByRole('link', { name: 'Открыть протокол' })
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(link.getAttribute('href')).toBe('/protocols/run-1')
  fireEvent.click(link)
  expect(navigate).toHaveBeenCalledWith('/protocols/run-1')
})

test('interrupted analysis clears progress and allows retrying without reloading the meeting', async () => {
  const { progress, reject, request } = await startProtocol()
  progress({ stage: 'chunk_start', chunk: 1, total: 1 })
  screen.getByText(/Ищем поручения, решения и вопросы/)
  await act(async () => { reject(new Error('Поток обработки прервался')) })
  expect((await screen.findByRole('alert')).textContent).toContain('Поток обработки прервался')
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.queryByRole('link', { name: 'Открыть протокол' })).toBeNull()

  request.mockResolvedValueOnce('/protocols/retry')
  fireEvent.click(screen.getByRole('button', { name: prepare }))
  await screen.findByRole('link', { name: 'Открыть протокол' })
  expect(screen.queryByRole('alert')).toBeNull()
})

test('unmounting during live protocol analysis aborts the stream signal and suppresses late navigation', async () => {
  const { progress, resolve, signal, navigate, unmount } = await startProtocol()
  expect(signal).toBeInstanceOf(AbortSignal)
  expect(signal?.aborted).toBe(false)

  unmount()
  expect(signal?.aborted).toBe(true)

  // Late progress or settlement after unmount must not navigate or error.
  progress({ stage: 'chunk_done', chunk: 1, total: 1, completed: 1 })
  await act(async () => { resolve('/protocols/late') })
  expect(navigate).not.toHaveBeenCalled()
})

test('changing import sources preserves typed text and follows the audio route', async () => {
  jest.spyOn(api.sharedMeetings, 'list').mockResolvedValue([])
  const { rerender } = render(<MeetingImportScreen shared />)
  screen.getByRole('main')
  screen.getByRole('tab', { name: 'Текст', selected: true })
  const text = 'Анна: Проверю смету.'
  fireEvent.change(screen.getByRole('textbox', { name: /Расшифровка/ }), { target: { value: text } })
  fireEvent.click(screen.getByRole('tab', { name: 'Файл' }))
  screen.getByRole('tab', { name: 'Файл', selected: true })
  fireEvent.click(screen.getByRole('tab', { name: 'Текст' }))
  screen.getByDisplayValue(text)
  rerender(<MeetingImportScreen shared initialSource="audio" />)
  await screen.findByRole('tab', { name: 'Аудио', selected: true })
  await act(async () => { rerender(<MeetingImportScreen shared embedded initialSource="audio" />) })
  expect(screen.queryByRole('main')).toBeNull()
})

test('saving from an agenda keeps its backlink and offers team settings when analysis hits the plan limit', async () => {
  const saved = { ...meeting, agendaId: 'ag-42' }
  const prefill = {
    agendaId: saved.agendaId, title: saved.title, meetingDate: saved.meetingDate, participants: 'Анна',
  }
  const navigate = jest.fn()
  const draft = {}
  const limit = 'Лимит авторазборов тарифа Free (3 в месяц) исчерпан.'
  jest.spyOn(api.sharedMeetings, 'list').mockResolvedValue([])
  jest.spyOn(api.sharedMeetings, 'get').mockResolvedValue(saved)
  const save = jest.spyOn(api.sharedMeetings, 'save').mockResolvedValue(saved)
  jest.spyOn(api, 'protocolHref').mockRejectedValue(Object.assign(new Error(limit), { status: 402 }))
  const { rerender } = render(
    <MeetingImportScreen shared embedded teamMode prefill={prefill} draft={draft} navigate={navigate} />,
  )
  await screen.findByText(/Встреча создаётся по сохранённой повестке/)
  screen.getByDisplayValue(saved.title)
  const openAgenda = () => fireEvent.click(screen.getByRole('button', { name: /Открыть повестку/ }))
  openAgenda()
  expect(navigate).toHaveBeenLastCalledWith('/agendas/ag-42')
  fireEvent.change(screen.getByRole('textbox', { name: /Расшифровка/ }), {
    target: { value: saved.transcript.original },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить и разобрать' }))
  await screen.findByText(limit)
  expect(save.mock.calls[0][0]).toMatchObject({
    agendaId: saved.agendaId, title: saved.title, meetingDate: saved.meetingDate, participants: saved.participants,
  })
  expect(navigate).toHaveBeenLastCalledWith('/meetings/' + saved.id)

  rerender(<MeetingImportScreen shared embedded teamMode meetingId={saved.id} draft={draft} navigate={navigate} />)
  await screen.findByRole('heading', { name: saved.title })
  expect(screen.getByRole('alert').textContent).toContain(limit)
  openAgenda()
  expect(navigate).toHaveBeenLastCalledWith('/agendas/ag-42')
  fireEvent.click(screen.getByRole('button', { name: 'Настроить тариф' }))
  expect(navigate).toHaveBeenLastCalledWith('/team')
})

test('saving a new transcript revision preserves agendaId from the existing meeting', async () => {
  const existing = { ...meeting, agendaId: 'ag-99' }
  const revised = {
    ...existing,
    revision: 2,
    sourceRevisionId: 's2',
    transcript: parseText('Анна: Обновлённая реплика.'),
  }
  jest.spyOn(api.sharedMeetings, 'get').mockResolvedValue(existing)
  const saveSpy = jest.spyOn(api.sharedMeetings, 'save').mockResolvedValue(revised)

  render(<MeetingImportScreen shared meetingId={existing.id} navigate={jest.fn()} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Новая редакция расшифровки' }))
  fireEvent.change(screen.getByRole('textbox', { name: /Расшифровка/ }), {
    target: { value: 'Анна: Обновлённая реплика.' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить редакцию' }))

  await screen.findByText('Анна: Обновлённая реплика.')
  expect(saveSpy).toHaveBeenCalledWith(
    expect.objectContaining({ agendaId: 'ag-99' }),
    expect.any(String),
    existing.id,
    existing.revision,
  )
})

test('failed cancelAudioDraft displays an error alert in the saved meetings sidebar', async () => {
  jest.spyOn(api.sharedMeetings, 'list').mockResolvedValue([])
  jest.spyOn(audioApi, 'list').mockResolvedValue([
    { jobId: 'job-err', status: 'done', progress: 100, fileName: 'call.wav', segmentCount: 3 },
  ])
  jest.spyOn(audioApi, 'cancel').mockRejectedValueOnce(new Error('Не удалось удалить черновик'))

  render(<MeetingImportScreen shared embedded />)
  await screen.findByText('call.wav')
  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))

  expect((await screen.findByRole('alert')).textContent).toContain('Не удалось удалить черновик')
})

test('clearing resumeJobId while on text tab with initialSource=audio does not snap back to audio', async () => {
  jest.spyOn(api.sharedMeetings, 'list').mockResolvedValue([])
  jest.spyOn(audioApi, 'list').mockResolvedValue([
    { jobId: 'job-bg', status: 'done', progress: 100, fileName: 'bg.wav', segmentCount: 1 },
  ])
  jest.spyOn(audioApi, 'status').mockRejectedValueOnce(new Error('Временная ошибка'))
  jest.spyOn(audioApi, 'cancel').mockResolvedValue(null)

  render(<MeetingImportScreen shared embedded initialSource="audio" />)
  await screen.findByRole('tab', { name: 'Аудио', selected: true })

  // Resume sets resumeJobId='job-bg'; failed status leaves audioActive=false so user can switch to Text tab.
  fireEvent.click(await screen.findByRole('button', { name: 'Проверить спикеров' }))
  await screen.findByText('Временная ошибка')

  fireEvent.click(screen.getByRole('tab', { name: 'Текст' }))
  expect(screen.getByRole('tab', { name: 'Текст', selected: true })).toBeTruthy()

  // Cancelling job-bg from the sidebar clears resumeJobId; user must stay on Text tab.
  fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
  await act(async () => {})
  expect(screen.getByRole('tab', { name: 'Текст', selected: true })).toBeTruthy()
})

test.each([
  {
    result: [{
      id: 'm1', title: 'Вчерашняя планёрка', meetingDate: '2026-02-02',
      updatedAt: '2026-02-02T10:00:00Z', sourceRevisionId: 's1', segmentCount: 2,
    }],
    expected: 'Вчерашняя планёрка',
  },
  { result: [], expected: /После сохранения встреча появится здесь/ },
])('retrying the saved meetings list preserves unsaved input when it returns $expected', async ({ result, expected }) => {
  let fail!: (error: Error) => void
  let recover!: (meetings: api.MeetingSummary[]) => void
  const list = jest.spyOn(api.sharedMeetings, 'list')
    .mockReturnValueOnce(new Promise((_, reject) => { fail = reject }))
    .mockReturnValueOnce(new Promise(resolve => { recover = resolve }))

  render(<MeetingImportScreen shared />)
  const title = 'Обсуждение бюджета'
  const transcript = 'Анна: Отправлю смету в пятницу.'
  fireEvent.change(screen.getByRole('textbox', { name: 'Название' }), { target: { value: title } })
  fireEvent.change(screen.getByRole('textbox', { name: 'Расшифровка' }), { target: { value: transcript } })

  const sidebar = within(screen.getByRole('complementary', { name: 'Сохранённые встречи' }))
  await act(async () => fail(new Error('Не удалось получить встречи')))
  expect(sidebar.getByRole('alert').textContent).toContain('Не удалось получить встречи')
  fireEvent.click(sidebar.getByRole('button', { name: 'Повторить' }))
  expect(sidebar.queryByRole('alert')).toBeNull()
  expect(list).toHaveBeenCalledTimes(2)
  await act(async () => recover(result))

  expect(sidebar.getByText(expected)).toBeTruthy()
  expect(sidebar.queryByRole('button', { name: 'Повторить' })).toBeNull()
  expect(screen.getByDisplayValue(title)).toBeTruthy()
  expect(screen.getByDisplayValue(transcript)).toBeTruthy()
})
