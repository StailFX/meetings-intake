import type { MouseEvent } from 'react'
import { localMeetings, sharedMeetings, type MeetingSummary } from '../../../meetingApi'
import { routeHref } from '../../../releaseRuntime'
import { parseText, readTranscriptFile, type ParsedTranscript } from '../../../transcriptImport'
import { meetingErrorMessage, meetingStatusBadge } from './format'
import type { MeetingDraft, MeetingErrors, MeetingStatusFilter } from './types'

export const meetingHref = (id: string) => routeHref(`/meetings/${encodeURIComponent(id)}`)
export const segmentHref = (id: string, segmentId: string) =>
  routeHref(`/sources/${encodeURIComponent(id)}/segments/${encodeURIComponent(segmentId)}`)

export function spaClick(path: string, navigate?: (path: string) => void) {
  if (!navigate) return undefined
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(path)
  }
}

export function prewarmMeetings(draft: MeetingDraft, shared: boolean): Promise<MeetingSummary[]> {
  if (draft.pending && draft.pendingShared === shared) return draft.pending
  const access = shared ? sharedMeetings : localMeetings
  const promise = access
    .list()
    .then((items) => {
      draft.meetings = items
      draft.meetingsShared = shared
      draft.loadedAt = Date.now()
      return items
    })
    .finally(() => {
      if (draft.pending === promise) {
        draft.pending = undefined
        draft.pendingShared = undefined
      }
    })
  draft.pending = promise
  draft.pendingShared = shared
  void promise.catch(() => {})
  return promise
}

export function filterMeetings(meetings: MeetingSummary[], filter: MeetingStatusFilter, query: string): MeetingSummary[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('ru')
  return meetings.filter((meeting) => {
    const status = meetingStatusBadge(meeting).kind
    if (filter === 'archived') {
      if (!meeting.archived) return false
    } else {
      if (meeting.archived) return false
      if (filter !== 'all' && status !== filter) return false
    }
    return !normalizedQuery || meeting.title.toLocaleLowerCase('ru').includes(normalizedQuery)
  })
}

export function validateMeetingFields(save: boolean, title: string, meetingDate: string, timeZone: string): MeetingErrors {
  const problems: MeetingErrors = {}
  if (save && !title.trim()) problems.title = 'Укажите название встречи.'
  if (save && !/^\d{4}-\d{2}-\d{2}$/.test(meetingDate)) problems.meetingDate = 'Укажите дату встречи.'
  try { new Intl.DateTimeFormat('ru', { timeZone: timeZone.trim() }).format() }
  catch { problems.timeZone = 'Укажите часовой пояс, например Europe/Moscow.' }
  return problems
}

export async function readFormTranscript(
  source: 'text' | 'file' | 'audio',
  file: File | undefined,
  text: string,
  participants: string[],
): Promise<{ transcript?: ParsedTranscript; error?: string }> {
  try {
    if (source === 'file' && !file) throw new Error('Выберите файл расшифровки (TXT или JSON).')
    const transcript = source === 'file' && file
      ? await readTranscriptFile(file, { participants })
      : parseText(text, { participants })
    return { transcript }
  } catch (issue) {
    return { error: meetingErrorMessage(issue) }
  }
}

export function invalidateDraftList(draft: MeetingDraft | undefined, deleteId?: string) {
  if (!draft) return
  draft.meetings = undefined
  draft.loadedAt = undefined
  if (deleteId) draft.byId?.delete(deleteId)
}
