import type { RunProgressEvent } from './meetingApi'

export type RunProgressState = {
  event: RunProgressEvent
  completed: number
}

export function runProgressLabel(event?: RunProgressEvent): string {
  if (!event) return 'Подготавливаем протокол…'
  switch (event.stage) {
    case 'plan':
      return Number.isFinite(event.chunks) && event.chunks > 1
        ? `Подготовлено фрагментов: ${event.chunks}…`
        : 'Подготавливаем расшифровку…'
    case 'chunk_start':
      if (!Number.isFinite(event.total) || !Number.isFinite(event.chunk) || event.total <= 1) {
        return 'Ищем поручения, решения и вопросы…'
      }
      return `Разбираем фрагмент ${event.chunk} из ${event.total}…`
    case 'chunk_repair':
      if (!Number.isFinite(event.total) || !Number.isFinite(event.chunk) || event.total <= 1) {
        return 'Уточняем привязку цитат…'
      }
      return `Уточняем привязку цитат (фрагмент ${event.chunk} из ${event.total})…`
    case 'chunk_done':
      if (!Number.isFinite(event.total) || !Number.isFinite(event.completed) || event.total <= 1) {
        return 'Фрагмент обработан…'
      }
      return `Готово фрагментов: ${event.completed} из ${event.total}…`
    case 'finalize':
      return 'Сверяем поручения с доской команды…'
    case 'manual':
      return 'Подготавливаем черновик протокола…'
    default:
      return 'Подготавливаем протокол…'
  }
}

export function runProgressPercent(progress: RunProgressState | null): number | undefined {
  if (!progress) return undefined
  const { event, completed } = progress
  const safeCompleted = Number.isFinite(completed) ? Math.max(0, completed) : 0
  switch (event.stage) {
    case 'plan':
      return 15
    case 'chunk_start':
    case 'chunk_repair':
    case 'chunk_done':
      return Number.isFinite(event.total) && event.total > 0
        ? Math.round(20 + (65 * Math.min(safeCompleted, event.total)) / event.total)
        : 20
    case 'finalize':
    case 'manual':
      return 90
    default:
      return undefined
  }
}
