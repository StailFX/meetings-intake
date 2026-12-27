/** @jest-environment jsdom */
import { buildTranscriptText, downloadTranscript } from '../src/features/sources/model/exportTranscript'
import type { SourcePayload } from '../src/apiClient'

const source = {
  meeting: {
    id: 'm1',
    runId: null,
    title: 'Тестовая встреча',
    meetingDate: '2026-12-12',
    timeZone: 'Europe/Moscow',
    participants: ['Алексей', 'Мария'],
    mode: null,
  },
  segmentId: null,
  segments: [
    {
      id: 's1',
      text: 'Обсудить новый проект',
      speaker: 'Алексей',
      startMs: 1000,
      endMs: 3500,
    },
    {
      id: 's2',
      text: 'Подготовить документацию',
      speaker: 'Мария',
      startMs: 4000,
      endMs: 6500,
    },
  ],
  linkedTasks: [],
  linkedQuestions: [],
} satisfies SourcePayload

test('builds transcript text with meeting information and all segments', () => {
  const result = buildTranscriptText(source)

  expect(result).toContain('Тестовая встреча')
  expect(result).toContain('Участники: Алексей, Мария')
  expect(result).toContain('Расшифровка:')
  expect(result).toContain('1. [0:01.000–0:03.500] Алексей: Обсудить новый проект')
  expect(result).toContain('2. [0:04.000–0:06.500] Мария: Подготовить документацию')
})

test('downloads transcript as a UTF-8 text file', () => {
  let capturedBlob: Blob | undefined
  const createObjectURL = jest.fn((blob: Blob) => {
    capturedBlob = blob
    return 'blob:test'
  })
  const revokeObjectURL = jest.fn()
  const click = jest.fn()

  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: createObjectURL,
  })

  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revokeObjectURL,
  })

  const originalClick = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = click

  try {
    downloadTranscript(source)

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledTimes(1)

    expect(capturedBlob).toBeDefined()
    expect(capturedBlob?.type).toBe('text/plain;charset=utf-8')

    const link = document.querySelector('a')
    expect(link).toBeNull()
  } finally {
    HTMLAnchorElement.prototype.click = originalClick
  }
})