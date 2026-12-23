import type { LatestRunInfo, MeetingInput, SavedMeeting } from '../meetingStorage'

export type { LatestRunInfo }

export type MeetingMetadataPatch = {
  title?: string
  meetingDate?: string
  timeZone?: string
  participants?: string[]
  agendaId?: string | null
  archived?: boolean
}

export type RunProgressEvent =
  | { stage: 'plan'; chunks: number }
  | { stage: 'chunk_start'; chunk: number; total: number }
  | { stage: 'chunk_repair'; chunk: number; total: number }
  | { stage: 'chunk_done'; chunk: number; total: number; completed: number }
  | { stage: 'finalize'; chunks: number }
  | { stage: 'manual' }

export type MeetingSummary = Pick<
  SavedMeeting,
  'id' | 'title' | 'meetingDate' | 'updatedAt' | 'sourceRevisionId' | 'archived' | 'agendaId' | 'latestRun'
> & { segmentCount: number }

export interface MeetingAccess {
  list(): Promise<MeetingSummary[]>
  get(id: string, revision?: string): Promise<SavedMeeting | undefined>
  save(input: MeetingInput, requestId: string, id?: string, expectedRevision?: number): Promise<SavedMeeting>
  patchMetadata?(id: string, patch: MeetingMetadataPatch): Promise<SavedMeeting>
  remove?(id: string): Promise<void>
}
