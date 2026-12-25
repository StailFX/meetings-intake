import { requireArray } from './httpSignals'
import type { ApiFetchOptions, MeetingSummary, SourceListItem, SourcePayload, SourceSearchResult } from './types'

export type ScopedRequest = <T>(
  path: string,
  body?: object,
  extraOptions?: Omit<ApiFetchOptions, 'apiBaseUrl'>,
) => Promise<T>

type ImportedSummary = Pick<MeetingSummary, 'id' | 'title' | 'meetingDate' | 'segmentCount'> & {
  sourceRevisionId: string
} & Partial<Pick<MeetingSummary, 'timeZone' | 'participants'>>

function isSourceSearchResult(value: unknown): value is SourceSearchResult {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.meetingId === 'string' &&
    typeof candidate.meetingTitle === 'string' &&
    typeof candidate.meetingDate === 'string' &&
    typeof candidate.segmentId === 'string' &&
    typeof candidate.text === 'string'
  )
}

export function createSourceApi(request: ScopedRequest) {
  return {
    async listSourceMeetings(): Promise<SourceListItem[]> {
      const [runs, imports] = await Promise.all([
        request<{ meetings?: unknown }>('/runs'),
        request<{ meetings?: unknown }>('/meetings'),
      ])
      const runList = requireArray<MeetingSummary>(runs?.meetings, '/runs')
      const importList = requireArray<ImportedSummary>(imports?.meetings, '/meetings')
      const byId = new Map<string, SourceListItem>()
      const runByRevision = new Map<string, MeetingSummary>()
      for (const run of runList) {
        if (!byId.has(run.id)) byId.set(run.id, run)
        if (run.sourceRevisionId) {
          const key = `${run.id}\0${run.sourceRevisionId}`
          if (!runByRevision.has(key)) runByRevision.set(key, run)
        }
      }
      for (const meeting of importList) {
        const run = meeting.sourceRevisionId
          ? runByRevision.get(`${meeting.id}\0${meeting.sourceRevisionId}`)
          : undefined
        byId.set(meeting.id, {
          runId: null,
          mode: null,
          participants: [],
          timeZone: '',
          actionCount: 0,
          publishedCount: 0,
          questionCount: 0,
          phase: '',
          ...run,
          ...meeting,
        })
      }
      return [...byId.values()].sort((a, b) => b.meetingDate.localeCompare(a.meetingDate))
    },
    async searchSources(query: string): Promise<SourceSearchResult[]> {
      const trimmed = query.trim()
      if (!trimmed) return []
      const data = await request<{ results?: unknown }>(
        '/sources/search?' + new URLSearchParams({ q: trimmed }).toString(),
      )
      return Array.isArray(data?.results) ? data.results.filter(isSourceSearchResult) : []
    },
    async getSource(meetingId: string, segmentId?: string | null): Promise<SourcePayload> {
      const base = '/sources/' + encodeURIComponent(meetingId)
      const path = segmentId ? `${base}/segments/${encodeURIComponent(segmentId)}` : base
      return request<SourcePayload>(path)
    },
  }
}
