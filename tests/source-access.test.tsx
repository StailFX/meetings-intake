/** @jest-environment jsdom */
import { act, render, screen } from '@testing-library/react'
import { notifyEntity, type SourcePayload } from '../src/apiClient'
import { createSandboxServices } from '../src/sandboxServices'
import { SourcesScreen } from '../src/SourcesScreen'

const transcript: SourcePayload = {
  meeting: {
    id: 'm1', sourceRevisionId: 'r1', title: 'Пилот', runId: null,
    meetingDate: '2026-12-12', timeZone: 'Europe/Moscow', participants: [], mode: null,
  },
  segmentId: null, segments: [{ id: 'r1:s1', text: 'Обсудили договор' }],
  linkedTasks: [], linkedQuestions: [],
}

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
