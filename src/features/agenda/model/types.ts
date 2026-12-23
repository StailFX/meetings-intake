import type { AgendaSuggestCommand, AgendaSuggestion } from '../../../apiClient'
import type { Agenda, QuestionStatus, TaskStatus } from './domainTypes'

export type MeetingItemSource = {
  source?: { meetingId: string; segmentId: string } | null
  sourceRevisionId?: string
}

export type AgendaHostServices = {
  listAgendas: () => Promise<Agenda[]>
  getAgenda: (id: string) => Promise<Agenda | undefined>
  saveAgenda: (draft: Agenda, expectedRevision: number) => Promise<Agenda>
  patchAgenda?: (id: string, patch: { archived?: boolean }) => Promise<Agenda>
  deleteAgenda?: (id: string) => Promise<void>
  suggestAgenda?: (command: AgendaSuggestCommand) => Promise<AgendaSuggestion>
  listMeetings: () => Promise<{ id: string; title: string }[]>
  listTasks: () => Promise<({ id: string; meetingId: string; title: string; assignee?: string | null; status: TaskStatus } & MeetingItemSource)[]>
  listQuestions: () => Promise<({ id: string; meetingId: string; text: string; status: QuestionStatus } & MeetingItemSource)[]>
  subscribe?: (entity: 'run' | 'task' | 'question' | 'agenda', fn: () => void) => () => void
}

export type AgendaCache = {
  agendas?: Agenda[]
  loadedAt?: number
  pending?: Promise<Agenda[]>
}

export type AgendaHostContext = {
  teamId?: string
  questionId?: string | null
  taskId?: string | null
  teamMode?: boolean
  embedded?: boolean
  aiParseEnabled?: boolean
  navigate?: (path: string) => void
  services?: AgendaHostServices
  cache?: AgendaCache
}
