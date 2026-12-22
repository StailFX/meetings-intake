import * as meetings from './meetingStorage'
import * as agendas from './agendaStorage'
import {
  notifyEntity,
  subscribeEntity,
  type AgendaSuggestCommand,
  type AgendaSuggestion,
  type ApiServices,
  type FollowupDigestPayload,
  type MeetingSummary,
  type SourcePayload,
} from './apiClient'

const STARTER_TOPICS: readonly [string, string][] = [
  ['Статус текущих задач', 'Синхронизация команды по текущим приоритетам.'],
  ['Планы и риски на неделю', 'Выявление возможных блокеров и договорённости.'],
  ['Открытые вопросы и следующие шаги', 'Фиксация решений и ответственных.'],
]

function formatRuDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  return match ? `${match[3]}.${match[2]}.${match[1]}` : value
}

function suggestLocalAgenda(command: AgendaSuggestCommand): AgendaSuggestion {
  const rawBudget = Number.isFinite(command.budgetMinutes) ? Math.floor(command.budgetMinutes) : 20
  const budget = Math.max(5, Math.min(480, rawBudget))
  const maxFit = Math.max(1, Math.floor(budget / 2))
  const count = Math.min(STARTER_TOPICS.length, maxFit, budget < 9 ? 2 : 3)
  const base = Math.max(2, Math.floor(budget / count))
  const rem = Math.max(0, budget - base * count)
  const items = STARTER_TOPICS.slice(0, count).map(([title, reason], index) => ({
    title,
    lead: '',
    minutes: base + (index < rem ? 1 : 0),
    ref: null,
    reason,
  }))
  const dateLabel = formatRuDate(command.date)
  const resolvedTitle = (command.title?.trim() || `Повестка на ${dateLabel}`).slice(0, 120)
  const isFallback = command.mode === 'live'
  return {
    title: resolvedTitle,
    items,
    mode: isFallback ? 'fallback' : 'manual',
    ...(isFallback ? { fallbackReason: 'В локальном режиме черновик собран по типовой структуре встречи.' } : {}),
    agentMeta: { attempts: 0, repairs: 0, durationMs: 0 },
  }
}

const unavailable = async (): Promise<never> => {
  throw new Error('В песочнице импортируйте синтетическую встречу. Публикация и серверный разбор доступны в защищённом пространстве.')
}
const teamId = 'demo'

export function createSandboxServices(): ApiServices {
  async function listMeetings(): Promise<MeetingSummary[]> {
    return (await meetings.listMeetings()).map(meeting => ({
      id: meeting.id, sourceRevisionId: meeting.sourceRevisionId, runId: '', mode: 'manual', phase: 'imported',
      title: meeting.title, meetingDate: meeting.meetingDate, timeZone: meeting.timeZone, participants: meeting.participants,
      segmentCount: meeting.transcript.segments.length, actionCount: 0, publishedCount: 0, questionCount: 0,
    }))
  }
  return {
    listMeetings,
    async listSourceMeetings() { return (await listMeetings()).map(row => ({ ...row, runId: null, mode: null })) },
    async getSource(meetingId, segmentId): Promise<SourcePayload> {
      const revisionId = segmentId ? /^([^:]+):s[1-9]\d*$/.exec(segmentId)?.[1] : undefined
      if (segmentId && !revisionId) throw new Error('Реплика не найдена в локальном импорте.')
      const meeting = await meetings.getMeeting(meetingId, revisionId)
      if (!meeting || meeting.id !== meetingId || (revisionId && meeting.sourceRevisionId !== revisionId)
        || (segmentId && !meeting.transcript.segments.some(segment => segment.id === segmentId))) {
        throw new Error('Реплика не найдена в локальном импорте этого браузера.')
      }
      return {
        meeting: { id: meeting.id, sourceRevisionId: meeting.sourceRevisionId, title: meeting.title,
          meetingDate: meeting.meetingDate, timeZone: meeting.timeZone, participants: meeting.participants, runId: null, mode: null },
        segmentId: segmentId ?? null,
        segments: meeting.transcript.segments.map(segment => ({ id: segment.id, text: segment.rawText,
          startMs: segment.startMs, endMs: segment.endMs, speaker: segment.speakerId })),
        linkedTasks: [], linkedQuestions: [],
      }
    },
    async listTasks() { return [] },
    async getTask() { return null },
    createTask: unavailable,
    updateTask: unavailable,
    createQuestion: unavailable,
    async searchSources() { return [] },
    async listQuestions() { return [] },
    setQuestionStatus: unavailable,
    async getLatestDigest() { return null },
    async generateDigest(body): Promise<FollowupDigestPayload> {
      const isFallback = body.mode === 'live'
      const scopeTitle = body.meetingId ? 'Выбранная встреча' : 'Все встречи команды'
      const headline = 'В локальном режиме сводка собирается без серверных поручений.'
      return {
        scopeTitle,
        asOfDate: body.asOfDate,
        headline,
        highlights: [],
        risks: [],
        nextSteps: [],
        shareText: `${scopeTitle} (${formatRuDate(body.asOfDate)}): ${headline}`,
        mode: isFallback ? 'fallback' : 'manual',
        ...(isFallback
          ? { fallbackReason: 'Автоматический дайджест доступен в защищённом пространстве команды.' }
          : {}),
        agentMeta: { attempts: 0, repairs: 0, durationMs: 0 },
      }
    },
    listAgendas: () => agendas.listAgendas(teamId),
    getAgenda: id => agendas.getAgenda(teamId, id),
    async suggestAgenda(command) {
      return suggestLocalAgenda(command)
    },
    async saveAgenda(draft, expectedRevision) {
      const saved = await agendas.saveAgenda({ ...draft, teamId }, expectedRevision)
      notifyEntity('agenda')
      return saved
    },
    async patchAgenda(id, patch) {
      const updated = await agendas.patchAgenda(teamId, id, patch)
      notifyEntity('agenda')
      return updated
    },
    async deleteAgenda(id) {
      await agendas.deleteAgenda(teamId, id)
      notifyEntity('agenda')
    },
    seedDemo: unavailable,
    subscribe: subscribeEntity,
    notify: notifyEntity,
  }
}
