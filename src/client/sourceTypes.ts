import type { MeetingSummary, QuestionItem, TaskItem } from './workspaceTypes'

export type SourceListItem = Omit<MeetingSummary, 'runId' | 'mode'> & {
  runId: string | null
  mode: MeetingSummary['mode'] | null
}

export type SourceDecision = {
  id: string
  text: string
  segmentId: string
}

export type SegmentLinkCounts = {
  tasks: number
  questions: number
  decisions: number
}

export type SourceSearchResult = {
  meetingId: string
  meetingTitle: string
  meetingDate: string
  segmentId: string
  speaker?: string | null
  text: string
  startMs?: number | null
  endMs?: number | null
}

export type SourcePayload = {
  meeting: {
    id: string
    runId: string | null
    title: string
    meetingDate: string
    timeZone: string
    sourceRevisionId?: string
    participants: string[]
    mode: string | null
  }
  segmentId: string | null
  segments: { id: string; text: string; speaker?: string | null; startMs?: number | null; endMs?: number | null }[]
  linkedTasks: TaskItem[]
  linkedQuestions: QuestionItem[]
  linkedDecisions?: SourceDecision[]
  segmentLinks?: Record<string, SegmentLinkCounts>
}
