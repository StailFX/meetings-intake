import type { RunProgressEvent } from './meetingApi'

export type RunProgressState = {
  event: RunProgressEvent
  completed: number
}

export function runProgressLabel(event?: RunProgressEvent): string {
  if (!event) return 'Подготавливаем протокол…'
  switch (event.stage) {
    case 'plan':
      return event.chunks > 1 ? `Подготовлено фрагментов: ${event.chunks}…` : 'Подготавливаем расшифровку…'
    case 'chunk_start':
      return event.total === 1
        ? 'Ищем поручения, решения и вопросы…'
        : `Разбираем фрагмент ${event.chunk} из ${event.total}…`
    case 'chunk_repair':
      return event.total === 1
        ? 'Уточняем привязку цитат…'
        : `Уточняем привязку цитат (фрагмент ${event.chunk} из ${event.total})…`
    case 'chunk_done':
      return event.total === 1
        ? 'Фрагмент обработан…'
        : `Готово фрагментов: ${event.completed} из ${event.total}…`
    case 'finalize':
      return 'Сверяем поручения с доской команды…'
    case 'manual':
      return 'Подготавливаем черновик протокола…'
  }
}

export function runProgressPercent(progress: RunProgressState | null): number | undefined {
  if (!progress) return undefined
  const { event, completed } = progress
  switch (event.stage) {
    case 'plan':
      return 15
    case 'chunk_start':
    case 'chunk_repair':
    case 'chunk_done':
      return event.total > 0 ? Math.round(20 + (65 * Math.min(completed, event.total)) / event.total) : 20
    case 'finalize':
    case 'manual':
      return 90
  }
}
