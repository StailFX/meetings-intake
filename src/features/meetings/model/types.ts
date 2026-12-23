import type { MeetingSummary } from '../../../meetingApi'
import type { SavedMeeting } from '../../../meetingStorage'

export type MeetingDraft = {
  current?: { title: string; meetingDate: string; timeZone: string; participants: string; text: string }
  meetings?: MeetingSummary[]
  meetingsShared?: boolean
  loadedAt?: number
  pending?: Promise<MeetingSummary[]>
  pendingShared?: boolean
  byId?: Map<string, SavedMeeting>
  pendingError?: { meetingId: string; text: string; planLimit: boolean }
}

export type MeetingPrefill = {
  agendaId?: string
  title?: string
  meetingDate?: string
  participants?: string
}

export type ImportRoute = {
  draft?: MeetingDraft
  aiParse?: boolean
  initialSource?: 'audio'
  meetingId?: string
  shared?: boolean
  embedded?: boolean
  teamMode?: boolean
  canInvite?: boolean
  prefill?: MeetingPrefill
  navigate?: (path: string) => void
}

export type MeetingField = 'title' | 'meetingDate' | 'timeZone' | 'transcript'
export type MeetingErrors = Partial<Record<MeetingField, string>>
export type MeetingStatusFilter = 'all' | 'ready' | 'draft' | 'published' | 'archived'
