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

export type Board = {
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
