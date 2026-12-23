import { formatDayMonth, meetingDate } from './dates'
import { scenarios } from './scenarios'

export type Step = 'draft' | 'pending' | 'todo' | 'in_progress' | 'done'

type State = {
  index: number
  step: Step
  date: string | null
  history: Step[]
}

type Action =
  | { type: 'select', index: number }
  | { type: 'setDate', date: string | null }
  | { type: 'advance', from: Step }
  | { type: 'back' }
  | { type: 'reset' }

const nextStep: Record<Step, Step> = {
  draft: 'pending',
  pending: 'todo',
  todo: 'in_progress',
  in_progress: 'done',
  done: 'in_progress',
}

function draft(index: number): State {
  return { index, step: 'draft', date: scenarios[index].date, history: [] }
}

function validDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < meetingDate) return false
  const day = new Date(date)
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === date
}

export const initialState = draft(0)

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'select':
      if (state.index === action.index || !Number.isInteger(action.index) || !scenarios[action.index]) return state
      return draft(action.index)
    case 'setDate':
      if (state.step !== 'draft' || (action.date !== null && !validDate(action.date))) return state
      return { ...state, date: action.date }
    case 'advance':
      if (action.from !== state.step || state.date === null) return state
      return { ...state, step: nextStep[state.step], history: [...state.history, state.step] }
    case 'back': {
      const previous = state.history.at(-1)
      if (!previous) return state
      return { ...state, step: previous, history: state.history.slice(0, -1) }
    }
    case 'reset':
      return draft(state.index)
  }
}

export const steps = {
  draft: ['Черновик', 'Опубликовать в примере'],
  pending: ['Ожидает принятия', 'Принять поручение'],
  todo: ['К работе', 'Начать'],
  in_progress: ['В работе', 'Завершить'],
  done: ['Готово', 'Вернуть в работу'],
}

export function formatDate(value: string) {
  return formatDayMonth(value)
}

export const boardSteps = ['pending', 'todo', 'in_progress', 'done'] as const

export function hintFor(step: Step, genitive: string, date: string | null, changed: boolean) {
  if (step === 'done') return 'Готово. Результат уже виден в сводке команды.'
  if (step === 'todo') return 'Поручение принято. Теперь можно начать работу.'
  if (step !== 'draft') return 'Теперь вы действуете от лица ' + genitive + '.'
  if (!date) return 'Укажите срок перед публикацией.'
  return changed ? 'Срок изменён. Сверьте его с цитатой.' : 'Вы ведущий. Попробуйте изменить срок.'
}
