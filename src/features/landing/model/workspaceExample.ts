import { addDays, formatDayMonth, meetingDate, upcomingHorizonEnd } from './dates'
import { formatDate, steps, type initialState } from './demoState'
import { scenarios } from './scenarios'

export const views = [
  { id: 'digest', label: 'Сводка', icon: 'digest', detail: 'Проверьте сроки и узнайте, кто ещё не принял поручение.' },
  { id: 'board', label: 'Доска', icon: 'board', detail: 'Следите за задачей от принятия до завершения.' },
  { id: 'protocol', label: 'Протокол', icon: 'document', detail: 'Уточните формулировку, исполнителя и срок до публикации.' },
  { id: 'source', label: 'Реплики', icon: 'quote', detail: 'Вернитесь к словам участника вместе с контекстом разговора.' },
  { id: 'agenda', label: 'Повестка', icon: 'calendar', detail: 'Выберите открытый вопрос и выделите время на обсуждение.' },
] as const

export type View = typeof views[number]['id']

export const meeting = 'Планёрка о запуске'
export const question = 'Кто согласует бюджет?'
export const waiting = { task: 'Собрать список гостей', owner: 'Илья', day: formatDayMonth(addDays(meetingDate, 3)) }
export const underway = { task: 'Проверить страницу запуска', owner: 'Вера', day: formatDayMonth(addDays(meetingDate, 2)) }

export function workspaceFor({ index, date, step }: typeof initialState) {
  const { task, name, quote } = scenarios[index]
  // The other two assignments stay fixed. Only accepted work due by the next week is upcoming.
  const due = (step === 'todo' || step === 'in_progress') && date && date <= upcomingHorizonEnd
  return {
    task, quote, owner: name, step,
    day: date ? formatDate(date) : 'Без срока',
    status: date ? steps[step][0] : 'Требует уточнения',
    upcoming: due ? 2 : 1,
    awaiting: step === 'pending' ? 2 : 1,
  }
}

export type Example = ReturnType<typeof workspaceFor>
