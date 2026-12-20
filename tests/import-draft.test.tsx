/** @jest-environment jsdom */
import { TextEncoder } from 'node:util'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import * as audioApi from '../src/audioApi'
import { sharedMeetings, type MeetingSummary } from '../src/meetingApi'
import MeetingImportScreen from '../src/MeetingImportScreen'

const saved: MeetingSummary = {
  id: 'm1', title: 'Вчерашняя планёрка', meetingDate: '2026-02-02',
  updatedAt: '2026-02-02T10:00:00Z', sourceRevisionId: 's1', segmentCount: 2,
}

test.each([
  { result: [saved], expected: saved.title },
  { result: [], expected: /После сохранения встреча появится здесь/ },
])('retrying the saved meetings list preserves unsaved input when it returns $expected', async ({ result, expected }) => {
  Object.assign(globalThis, { TextEncoder })
  jest.spyOn(audioApi, 'list').mockResolvedValue([])
  let fail!: (error: Error) => void
  let recover!: (meetings: MeetingSummary[]) => void
  const list = jest.spyOn(sharedMeetings, 'list')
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
