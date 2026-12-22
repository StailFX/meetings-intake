import type { SourcePayload } from './apiClient'

export type QuoteRange = [number, number]

export function uniqueQuoteRange(text: string, quote?: string | null): QuoteRange | undefined {
  if (!quote) return
  const at = text.indexOf(quote)
  if (at >= 0 && text.indexOf(quote, at + 1) === -1) return [at, at + quote.length]
}

export function verifyEvidence(source: SourcePayload, meetingId: string, segmentId: string | undefined, search: string):
  { error?: string; range?: QuoteRange } {
  const params = new URLSearchParams(search)
  const revision = params.get('revisionId')
  if (source.meeting.id !== meetingId || (revision !== null && revision !== source.meeting.sourceRevisionId)) {
    return { error: 'Ссылка указывает на другую встречу или редакцию расшифровки.' }
  }
  const segment = source.segments.find((row) => row.id === segmentId)
  if ((segmentId ?? null) !== source.segmentId || (segmentId && !segment)) {
    return { error: 'Реплика не найдена в указанной редакции.' }
  }
  const quote = params.get('quote')
  const start = params.get('start')
  const end = params.get('end')
  if (quote === null && start === null && end === null) return {}
  if (segment && quote && start === null && end === null && segment.text === quote) return { range: [0, quote.length] }
  if (segment && quote && start !== null && end !== null && /^\d+$/.test(start) && /^\d+$/.test(end)) {
    const from = Number(start), to = Number(end)
    if (Number.isSafeInteger(from) && Number.isSafeInteger(to) && from < to && to <= segment.text.length
      && segment.text.slice(from, to) === quote) return { range: [from, to] }
  }
  return { error: 'Цитата или её границы не совпадают с исходной репликой.' }
}

export function formatTime(ms: number): string {
  const safe = Number.isFinite(ms) ? Math.floor(Math.max(0, ms)) : 0
  const seconds = Math.floor(safe / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}.${String(safe % 1000).padStart(3, '0')}`
}
