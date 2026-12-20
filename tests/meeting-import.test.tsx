/** @jest-environment jsdom */
import * as audioApi from '../src/audioApi'
import * as client from '../src/apiClient'
import { randomUUID } from 'node:crypto'
import { TextEncoder } from 'node:util'
import { act, fireEvent, render, screen } from '@testing-library/react'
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
  render(<MeetingImportScreen shared meetingId={meeting.id} navigate={navigate} />)
  fireEvent.click(await screen.findByRole('button', { name: prepare }))
  expect(request).toHaveBeenCalledTimes(1)
  const report = request.mock.calls[0][5]
  if (!report) throw new Error('Missing stream progress callback')
  const progress = (event: api.RunProgressEvent) => act(() => report(event))
  return { progress, resolve, reject, navigate, request }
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

  resolve('/protocols/run-1')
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
  reject(new Error('Поток обработки прервался'))
  expect((await screen.findByRole('alert')).textContent).toContain('Поток обработки прервался')
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.queryByRole('link', { name: 'Открыть протокол' })).toBeNull()

  request.mockResolvedValueOnce('/protocols/retry')
  fireEvent.click(screen.getByRole('button', { name: prepare }))
  await screen.findByRole('link', { name: 'Открыть протокол' })
  expect(screen.queryByRole('alert')).toBeNull()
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
