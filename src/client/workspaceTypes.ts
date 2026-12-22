export type MeetingSummary = {
  sourceRevisionId?: string
  id: string
  runId: string
  title: string
  meetingDate: string
  timeZone: string
  participants: string[]
  mode: 'live' | 'manual'
  phase: string
  segmentCount: number
  actionCount: number
  publishedCount: number
  questionCount: number
}

export type TaskActivityItem = {
  at: string
  actor: string
  type: string
  detail?: string
}

export type ExternalRef = {
  provider?: string | null
  key?: string | null
  url?: string | null
}

export type TaskItem = {
  id: string
  meetingId: string
  meetingTitle?: string
  runId?: string
  title: string
  assignee?: string | null
  assigneeUserId?: string | null
  proposedBy?: string
  dueDate?: string | null
  quote?: string | null
  notes?: string | null
  rejectionReason?: string | null
  archived?: boolean
  externalRef?: ExternalRef | null
  activity?: TaskActivityItem[]
  status: 'todo' | 'in_progress' | 'done'
  assignmentState?: 'pending' | 'accepted' | 'rejected'
  revision: number
  source?: { meetingId: string; segmentId: string } | null
}

export type QuestionItem = {
  id: string
  meetingId: string
  meetingTitle?: string
  runId?: string
  text: string
  quote?: string
  status: 'open' | 'closed'
  answer?: string | null
  closedAt?: string | null
  closedBy?: string | null
  revision: number
  source?: { meetingId: string; segmentId: string } | null
}

export type FollowupDigestBullet = {
  text: string
  ref?: { kind: 'task' | 'question'; id: string; meetingId: string } | null
}

export type FollowupDigestCommand = {
  meetingId: string | null
  asOfDate: string
  mode: 'live' | 'manual'
  signal?: AbortSignal
}

export type FollowupDigestPayload = {
  scopeTitle: string
  asOfDate: string
  headline: string
  highlights: FollowupDigestBullet[]
  risks: FollowupDigestBullet[]
  nextSteps: FollowupDigestBullet[]
  shareText: string
  mode: 'live' | 'manual' | 'fallback'
  fallbackReason?: string
  savedAt?: string
  agentMeta?: AgendaSuggestAgentMeta
}

export type AgendaSuggestRef = {
  kind: 'task' | 'question'
  id: string
  meetingId: string
}

export type AgendaSuggestCommand = {
  budgetMinutes: number
  date: string
  title?: string
  mode: 'live' | 'manual'
  excludeRefs?: AgendaSuggestRef[]
}

export type AgendaSuggestedItem = {
  title: string
  lead: string
  minutes: number
  ref: AgendaSuggestRef | null
  reason: string
}

export type AgendaSuggestAgentMeta = {
  model?: string
  attempts: number
  repairs: number
  durationMs: number
  tokens?: { prompt: number; completion: number; total: number }
}

export type AgendaSuggestion = {
  title: string
  items: AgendaSuggestedItem[]
  mode: 'live' | 'manual' | 'fallback'
  fallbackReason?: string
  agentMeta?: AgendaSuggestAgentMeta
}

export type SyncEntity = 'run' | 'task' | 'question' | 'agenda'
