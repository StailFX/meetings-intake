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

export type AgendaSuggestion = {
  title: string
  items: AgendaSuggestedItem[]
  mode: 'live' | 'manual' | 'fallback'
  fallbackReason?: string
  agentMeta?: AgendaSuggestAgentMeta
}

export type SyncEntity = 'run' | 'task' | 'question' | 'agenda'
