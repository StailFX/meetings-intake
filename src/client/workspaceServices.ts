import { createAgendaApi } from './agendaApi'
import { apiJson } from './http'
import { requireArray } from './httpSignals'
import { createSourceApi, type ScopedRequest } from './sourceApi'
import { notifyEntity, subscribeEntity } from './syncChannel'
import { createTaskQuestionApi } from './taskQuestionApi'
import type { FollowupDigestCommand, FollowupDigestPayload, MeetingSummary } from './types'

export function createApiServices(getActor: () => string, apiBaseUrl?: string) {
  const request: ScopedRequest = <T,>(path: string, body?: object, extraOptions?: Parameters<ScopedRequest>[2]) => {
    const mergedOptions = apiBaseUrl || extraOptions
      ? { ...(apiBaseUrl ? { apiBaseUrl } : {}), ...extraOptions }
      : undefined
    return apiJson<T>(path, body, mergedOptions)
  }

  return {
    async listMeetings(signal?: AbortSignal): Promise<MeetingSummary[]> {
      const data = await request<{ meetings?: unknown }>('/runs', undefined, signal ? { signal } : undefined)
      return requireArray<MeetingSummary>(data?.meetings, '/runs')
    },
    ...createSourceApi(request),
    ...createAgendaApi(request),
    ...createTaskQuestionApi(request, getActor),
    async getLatestDigest(meetingId?: string | null): Promise<FollowupDigestPayload | null> {
      try {
        const query = meetingId ? '?' + new URLSearchParams({ meetingId }).toString() : ''
        const data = await request<{ digest?: FollowupDigestPayload | null }>('/followup/digest/latest' + query)
        return data?.digest ?? null
      } catch (error) { if ((error as { status?: number })?.status === 404) return null; throw error }
    },
    async generateDigest(body: FollowupDigestCommand, signal?: AbortSignal): Promise<FollowupDigestPayload> {
      const effectiveSignal = signal ?? body.signal
      return request<FollowupDigestPayload>(
        '/followup/digest',
        { meetingId: body.meetingId, asOfDate: body.asOfDate, mode: body.mode },
        effectiveSignal ? { signal: effectiveSignal } : undefined,
      )
    },
    async seedDemo(): Promise<void> {
      await request('/demo/seed', {})
      notifyEntity('run'); notifyEntity('task'); notifyEntity('question'); notifyEntity('agenda')
    },
    subscribe: subscribeEntity,
    notify: notifyEntity,
  }
}

export type ApiServices = ReturnType<typeof createApiServices>
