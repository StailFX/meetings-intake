import type { MouseEvent } from 'react'
import type { ApiServices, SourceListItem, SourcePayload } from '../../../apiClient'

export type SourcesCache = {
  meetings?: SourceListItem[]
  loadedAt?: number
  pending?: Promise<SourceListItem[]>
  byMeeting?: Map<string, SourcePayload>
}

export type SourcesScreenProps = {
  listPath: '/meetings' | '/sources'
  writable: boolean
  canContribute?: boolean
  followupEnabled: boolean
  meetingId?: string
  segmentId?: string
  search?: string
  services: ApiServices
  navigate: (path: string) => void
  cache?: SourcesCache
}

export type TaskModalSegment = { id: string; text: string; speaker?: string | null }
export type QuestionModalSegment = { id: string; text: string }

export type SegmentLinkCountsMap = Record<string, { tasks: number; questions: number; decisions: number }>

export type SourceLinkBuilder = (path: string) => {
  href: string
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void
}
