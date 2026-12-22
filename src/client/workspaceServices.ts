import { createAgendaApi } from './agendaApi'
import { apiJson } from './http'
import { requireArray } from './httpSignals'
import { createSourceApi, type ScopedRequest } from './sourceApi'
import { notifyEntity, subscribeEntity } from './syncChannel'
import type {
  ExternalRef,
  FollowupDigestCommand,
  FollowupDigestPayload,
  MeetingSummary,
  QuestionItem,
  TaskItem,
} from './types'

function samePersonName(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = typeof a === 'string' ? a.trim().toLocaleLowerCase('ru') : ''
  const right = typeof b === 'string' ? b.trim().toLocaleLowerCase('ru') : ''
  return Boolean(left) && left === right
}

export function createApiServices(getActor: () => string, apiBaseUrl?: string) {
  const request: ScopedRequest = <T,>(path: string, body?: object, extraOptions?: Parameters<ScopedRequest>[2]) => {
    const mergedOptions = apiBaseUrl || extraOptions
      ? { ...(apiBaseUrl ? { apiBaseUrl } : {}), ...extraOptions }
      : undefined
    return apiJson<T>(path, body, mergedOptions)
  }

  return {
    async listMeetings(): Promise<MeetingSummary[]> {
      const data = await request<{ meetings?: unknown }>('/runs')
      return requireArray<MeetingSummary>(data?.meetings, '/runs')
    },
    ...createSourceApi(request),
    ...createAgendaApi(request),
    async listTasks(filters?: { meetingId?: string; assignee?: string }): Promise<TaskItem[]> {
      const data = await request<{ tasks?: unknown }>('/tasks')
      return requireArray<TaskItem>(data?.tasks, '/tasks').filter(
        (task) =>
          (!filters?.meetingId || task.meetingId === filters.meetingId) &&
          (!filters?.assignee || samePersonName(task.assignee, filters.assignee)),
      )
    },
    async getTask(taskId: string): Promise<TaskItem | null> {
      try { return await request<TaskItem>('/tasks/' + encodeURIComponent(taskId)) }
      catch (error) { if ((error as { status?: number })?.status === 404) return null; throw error }
    },
    async createTask(command: {
      requestId: string; title: string; assignee?: string | null; assigneeUserId?: string | null
      dueDate?: string | null; notes?: string | null; meetingId?: string | null
      meetingTitle?: string | null; segmentId?: string | null; quote?: string | null; externalRef?: ExternalRef | null
    }): Promise<TaskItem> {
      const created = await request<TaskItem>('/tasks', { ...command, actor: getActor() })
      notifyEntity('task')
      return created
    },
    async updateTask(command: {
      taskId: string; expectedRevision: number; requestId: string
      patch: {
        assignmentState?: 'accepted' | 'rejected'; rejectionReason?: string | null
        status?: 'todo' | 'in_progress' | 'done'; assigneeUserId?: string; title?: string
        dueDate?: string | null; notes?: string | null; archived?: boolean; externalRef?: ExternalRef | null
      }
    }): Promise<TaskItem> {
      const updated = await request<TaskItem>('/tasks/' + encodeURIComponent(command.taskId), {
        requestId: command.requestId, expectedRevision: command.expectedRevision, actor: getActor(), patch: command.patch,
      })
      notifyEntity('task')
      return updated
    },
    async listQuestions(): Promise<QuestionItem[]> {
      const data = await request<{ questions?: unknown }>('/questions')
      return requireArray<QuestionItem>(data?.questions, '/questions')
    },
    async setQuestionStatus(command: {
      questionId: string; expectedRevision: number; requestId: string; status: 'open' | 'closed'; answer?: string
    }): Promise<QuestionItem> {
      const updated = await request<QuestionItem>('/questions/' + encodeURIComponent(command.questionId), {
        requestId: command.requestId, expectedRevision: command.expectedRevision, status: command.status,
        ...(command.answer !== undefined ? { answer: command.answer } : {}),
      })
      notifyEntity('question')
      return updated
    },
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
    async createQuestion(command: {
      requestId: string; meetingId: string; meetingTitle?: string; segmentId?: string; quote?: string; text: string
    }): Promise<QuestionItem> {
      const created = await request<QuestionItem>('/questions', command)
      notifyEntity('question')
      return created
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
