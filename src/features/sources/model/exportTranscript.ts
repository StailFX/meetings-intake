
import type { SourcePayload } from '../../../apiClient'
import { formatTime } from '../../../sourceEvidence'
import { formatSourceDate } from './format'

export function buildTranscriptText(source: SourcePayload): string {
  const { meeting, segments } = source

    const header = [
    meeting.title,
    `Дата: ${formatSourceDate(meeting.meetingDate)}`,
    meeting.participants.length > 0
      ? `Участники: ${meeting.participants.join(', ')}`
      : null,
    '',
    'Расшифровка:',
    '',
  ].filter((line) => line !== null)

  const transcript = segments.map((segment, index) => {
    const speaker = segment.speaker?.trim() || 'Говорящий неизвестен'

    const timestamp =
      segment.startMs != null && segment.endMs != null
        ? `[${formatTime(segment.startMs)}–${formatTime(segment.endMs)}] `
        : ''

    return `${index + 1}. ${timestamp}${speaker}: ${segment.text}`
  })

  return [...header, ...transcript].join('\n')
}

export function downloadTranscript(source: SourcePayload): void {
  const content = buildTranscriptText(source)
  const blob = new Blob(['\uFEFF', content], {
    type: 'text/plain;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  const safeTitle = source.meeting.title
    .trim()
    .replace(/[<>:"\/\\|?*\u0000-\u001F]/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 100)

  link.href = url
  link.download = `${safeTitle || 'расшифровка'}.txt`

  document.body.append(link)
  link.click()
  link.remove()

  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
