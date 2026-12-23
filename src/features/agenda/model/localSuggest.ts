import { newRequestId, type AgendaSuggestCommand, type AgendaSuggestion } from '../../../apiClient'
import { formatDate, sourceKey } from './domain'
import type { Agenda, AgendaItem, AgendaSource } from './domainTypes'
import { dateToday } from './format'

export function buildSuggestCommand(agenda: Agenda, remaining: number, aiParseEnabled: boolean): AgendaSuggestCommand {
  const excludeRefs = agenda.items.flatMap((item) =>
    item.ref ? [{ kind: item.ref.kind, id: item.ref.id, meetingId: item.ref.meetingId }] : [],
  )
  return {
    budgetMinutes: Math.min(remaining, 480),
    date: /^\d{4}-\d{2}-\d{2}$/.test(agenda.date) ? agenda.date : dateToday(),
    title: agenda.title.trim().slice(0, 300),
    mode: aiParseEnabled ? 'live' : 'manual',
    excludeRefs,
  }
}

export function suggestFromLocalSources(command: AgendaSuggestCommand, available: AgendaSource[]): AgendaSuggestion {
  const excluded = new Set((command.excludeRefs ?? []).map((ref) => sourceKey(ref)))
  const candidates = available.filter((src) => !excluded.has(sourceKey(src.ref)))
  const budget = Math.max(5, Math.min(480, Math.floor(command.budgetMinutes)))
  const maxFit = Math.max(1, Math.floor(budget / 2))
  const target = Math.min(candidates.length, maxFit, budget >= 15 ? Math.floor(budget / 5) : Math.floor(budget / 3))
  const starters: readonly [string, string][] = [
    ['Статус текущих задач', 'Синхронизация команды по текущим приоритетам.'],
    ['Планы и риски на неделю', 'Выявление возможных блокеров и договорённости.'],
    ['Открытые вопросы и следующие шаги', 'Фиксация решений и ответственных.'],
  ]
  const count = target > 0 ? target : Math.min(starters.length, maxFit, budget < 9 ? 2 : 3)
  const base = Math.max(2, Math.floor(budget / count))
  const rem = Math.max(0, budget - base * count)
  const items = target > 0
    ? candidates.slice(0, count).map((src, i) => ({
        title: src.title,
        lead: src.lead,
        minutes: base + (i < rem ? 1 : 0),
        ref: src.ref,
        reason: src.ref.kind === 'question' ? 'Открытый вопрос команды.' : 'Открытое поручение команды.',
      }))
    : starters.slice(0, count).map(([title, reason], i) => ({
        title,
        lead: '',
        minutes: base + (i < rem ? 1 : 0),
        ref: null,
        reason,
      }))
  return {
    title: command.title?.trim() || `Повестка на ${formatDate(command.date)}`,
    items,
    mode: command.mode === 'live' ? 'fallback' : 'manual',
    ...(command.mode === 'live' ? { fallbackReason: 'В локальном режиме черновик собран по типовой структуре встречи.' } : {}),
  }
}

export function prepareSuggestedItems(currentItems: AgendaItem[], suggestion: AgendaSuggestion) {
  const seen = new Set(currentItems.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
  const prepared: { item: AgendaItem; reason: string }[] = []
  for (const suggested of suggestion.items) {
    if (suggested.ref) {
      const key = sourceKey(suggested.ref)
      if (seen.has(key)) continue
      seen.add(key)
    }
    prepared.push({
      item: {
        id: newRequestId(),
        title: suggested.title,
        lead: suggested.lead ?? '',
        minutes: String(suggested.minutes),
        ref: suggested.ref ?? null,
      },
      reason: suggested.reason || '',
    })
  }
  return {
    uniqueAdded: prepared.map((entry) => entry.item),
    nextReasons: Object.fromEntries(
      prepared.filter((entry) => entry.reason).map((entry) => [entry.item.id, entry.reason]),
    ),
  }
}

export function formatSuggestionNotice(addedCount: number, suggestion: AgendaSuggestion, aiParseEnabled: boolean) {
  if (!addedCount) return 'Подходящих новых тем для добавления не осталось.'
  if (suggestion.mode === 'fallback') {
    return suggestion.fallbackReason || 'Авторазбор временно недоступен — черновик повестки собран по приоритетам команды.'
  }
  if (suggestion.mode === 'manual') {
    return aiParseEnabled
      ? 'Черновик повестки собран по приоритетам команды — проверьте и сохраните.'
      : 'Черновик собран по приоритету задач и вопросов (авторазбор отключён).'
  }
  return 'Черновик повестки предложен по открытым задачам и вопросам — проверьте и сохраните.'
}
