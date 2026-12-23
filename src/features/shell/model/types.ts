import type { AgendaCache } from '../../../AgendaScreen'
import type { TeamPlan } from '../../../apiClient'
import type { LoadingTone } from '../../../GuestAccess'
import type { MeetingDraft } from '../../../MeetingImportScreen'
import type { RemoteWarmCache } from '../../../RemoteSlot'
import type { SourcesCache } from '../../../SourcesScreen'
import type { TeamCache } from '../../../Team'

export type SectionKey = 'team' | 'meetings' | 'protocol' | 'board' | 'followup' | 'agenda' | 'sources'

export type ParsedRoute =
  | { section: 'team'; route: string }
  | { section: 'meetings'; meetingId?: string; route: string }
  | { section: 'protocol'; route: string }
  | { section: 'board'; route: string }
  | { section: 'followup'; route: string }
  | { section: 'agenda'; id?: string; route: string }
  | { section: 'sources'; meetingId?: string; segmentId?: string; route: string }

export type NavItem = {
  key: SectionKey
  label: string
  shortLabel: string
  href: string
  icon: string
}

export type ShellBilling = {
  plan: TeamPlan
  monthlyRunsUsed: number
  monthlyRunsLimit: number
}

export type RemoteSlotConfig = {
  cacheSlot: 'protocol' | 'board' | 'followup'
  url: string
  title: string
  mountKey: string
  context: Record<string, unknown>
}

export type ShellCaches = {
  meetingDraft: MeetingDraft
  agendaCache: AgendaCache
  sourcesCache: SourcesCache
  teamCache: TeamCache
  remoteWarmCache: RemoteWarmCache
}

export type ConfirmRequest = (opts: {
  title: string
  description: string
  label: string
  onConfirm: () => void
}) => void

export type CurtainState = {
  phase: 'visible' | 'leaving' | 'hidden'
  tone: LoadingTone
  caption?: string
}
