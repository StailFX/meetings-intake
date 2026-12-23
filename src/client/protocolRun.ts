import { apiJson } from '../apiClient'
import type { SavedMeeting } from '../meetingStorage'
import { isRecord, protocolLimit, type RunProgressEvent } from './meetingValidation'
import { streamProtocolRun } from './protocolStream'

export async function protocolHref(
  meeting: SavedMeeting,
  mode: 'manual' | 'live',
  shared: boolean,
  standaloneUrl?: string,
  apiBaseUrl?: string,
  onProgress?: (event: RunProgressEvent) => void,
  signal?: AbortSignal,
) {
  const segments = meeting.transcript.segments
  const limit = protocolLimit(segments)
  if (limit) throw new Error(limit)
  const transcript = segments.map(segment => segment.rawText).join('\n')
  if (meeting.participants.length > 100 || meeting.participants.some((name) => Array.from(name).length > 150)) {
    throw new Error('Протокол принимает до 100 участников с именами длиной до 150 символов.')
  }
  const payload = {
    requestId: `import:${meeting.sourceRevisionId}:${mode}`,
    mode,
    transcript,
    meetingTitle: meeting.title,
    meetingDate: meeting.meetingDate,
    timeZone: meeting.timeZone,
    participants: meeting.participants,
    ...(shared ? { meetingId: meeting.id, sourceRevisionId: meeting.sourceRevisionId } : {}),
  }
  const runOptions = apiBaseUrl || signal
    ? { ...(apiBaseUrl ? { apiBaseUrl } : {}), ...(signal ? { signal } : {}) }
    : undefined
  const body = mode === 'live' && onProgress
    ? await streamProtocolRun(payload, onProgress, apiBaseUrl, signal)
    : await apiJson<unknown>('/runs', payload, runOptions)
  if (!isRecord(body) || typeof body.runId !== 'string' || !body.runId) {
    throw new Error('Сервер не вернул идентификатор протокола.')
  }
  if (shared) return '/protocols/' + encodeURIComponent(body.runId)
  const url = new URL(standaloneUrl || '/', location.origin)
  url.searchParams.set('runId', body.runId)
  return url.href
}
