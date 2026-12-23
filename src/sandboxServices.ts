import * as agendas from './agendaStorage'
import { notifyEntity, subscribeEntity, type ApiServices, type MeetingSummary, type SourcePayload } from './apiClient'
import { buildSandboxDigest, suggestLocalAgenda } from './client/sandboxHelpers'
import * as meetings from './meetingStorage'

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
    async generateDigest(body) { return buildSandboxDigest(body) },
    listAgendas: () => agendas.listAgendas(teamId),
    getAgenda: id => agendas.getAgenda(teamId, id),
    async suggestAgenda(command) { return suggestLocalAgenda(command) },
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
