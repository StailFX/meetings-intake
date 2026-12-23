import { requireArray } from './httpSignals'
import type { ScopedRequest } from './sourceApi'
import { notifyEntity } from './syncChannel'
import type { ExternalRef, QuestionItem, TaskItem } from './types'

function samePersonName(a: string | null | undefined, b: string | null | undefined): boolean {
  const left = typeof a === 'string' ? a.trim().toLocaleLowerCase('ru') : ''
  const right = typeof b === 'string' ? b.trim().toLocaleLowerCase('ru') : ''
  return Boolean(left) && left === right
}

export function createTaskQuestionApi(request: ScopedRequest, getActor: () => string) {
  return {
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
    async createQuestion(command: {
      requestId: string; meetingId: string; meetingTitle?: string; segmentId?: string; quote?: string; text: string
    }): Promise<QuestionItem> {
      const created = await request<QuestionItem>('/questions', command)
      notifyEntity('question')
      return created
    },
  }
}
