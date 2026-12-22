export type SourceRef = {
  kind: 'question' | 'task'
  id: string
  meetingId: string
}

export type AgendaItem = {
  id: string
  title: string
  lead: string
  minutes: string
  ref: SourceRef | null
}

export type Agenda = {
  id: string
  teamId: string
  revision: number
  title: string
  date: string
  budgetMinutes: string
  archived?: boolean
  items: AgendaItem[]
}

export type QuestionStatus = 'open' | 'closed' | (string & {})
export type TaskStatus = 'todo' | 'in_progress' | 'done' | (string & {})

type Board = {
  meetings: { id: string; title: string }[]
  questions: { id: string; meetingId: string; text: string; status: QuestionStatus }[]
  tasks: { id: string; meetingId: string; title: string; assignee: string | null; status: TaskStatus }[]
}

export type AgendaSource = {
  ref: SourceRef
  title: string
  meeting: string
  lead: string
}

export function isPositiveMinutes(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0
}

export function totalMinutes(items: AgendaItem[]) {
  return items.reduce((total, item) => total + (isPositiveMinutes(item.minutes) ? Number(item.minutes) : 0), 0)
}

export function sourceKey(source: SourceRef) {
  return JSON.stringify([source.kind, source.meetingId, source.id])
}

export function listAgendaSources(board: Board): AgendaSource[] {
  const meetingNames = new Map(board.meetings.map((meeting) => [meeting.id, meeting.title]))

  return [
    ...board.questions.filter((question) => question.status === 'open').map((question) => ({
      ref: { kind: 'question' as const, id: question.id, meetingId: question.meetingId },
      title: question.text,
      meeting: meetingNames.get(question.meetingId) ?? '',
      lead: '',
    })),
    ...board.tasks.filter((task) => task.status === 'todo' || task.status === 'in_progress').map((task) => ({
      ref: { kind: 'task' as const, id: task.id, meetingId: task.meetingId },
      title: task.title,
      meeting: meetingNames.get(task.meetingId) ?? '',
      lead: task.assignee ?? '',
    })),
  ]
}

export function linkedQuestion(sources: AgendaSource[], id: string) {
  return sources.find(({ ref }) => ref.kind === 'question' && ref.id === id)
}

export function linkedTask(sources: AgendaSource[], id: string) {
  return sources.find(({ ref }) => ref.kind === 'task' && ref.id === id)
}

export function moveTopic(items: AgendaItem[], id: string, delta: -1 | 1) {
  const index = items.findIndex((item) => item.id === id)
  const destination = index + delta
  if (index < 0 || destination < 0 || destination >= items.length) return items

  const updated = [...items]
  const [item] = updated.splice(index, 1)
  updated.splice(destination, 0, item)
  return updated
}

export function formatDate(date: string) {
  return date ? date.split('-').reverse().join('.') : 'Дата не указана'
}

function isCalendarDate(value: string) {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function validationError(agenda: Agenda) {
  if (!agenda.title.trim() || !isCalendarDate(agenda.date) || !isPositiveMinutes(agenda.budgetMinutes)) {
    return 'Укажи название, дату и положительный бюджет в минутах.'
  }
  if (agenda.items.some((item) => !item.title.trim() || !isPositiveMinutes(item.minutes))) {
    return 'У каждой темы должны быть название и целое число минут больше нуля.'
  }
  if (!Number.isSafeInteger(totalMinutes(agenda.items))) {
    return 'Сумма минут слишком велика.'
  }
  const sources = agenda.items.flatMap((item) => item.ref ? [sourceKey(item.ref)] : [])
  if (new Set(sources).size !== sources.length) return 'Каждый источник можно добавить только один раз.'
  return ''
}

export function agendaText(agenda: Agenda) {
  return [
    agenda.title.trim(),
    `Дата: ${formatDate(agenda.date)}`,
    '',
    ...agenda.items.map((item, index) =>
      `${index + 1}. ${item.title.trim()} — ${item.lead.trim() || 'Ведущий не назначен'}, ${Number(item.minutes)} мин`,
    ),
    '',
    `Всего: ${totalMinutes(agenda.items)} мин`,
  ].join('\n')
}
