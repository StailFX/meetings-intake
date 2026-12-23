import type { AgendaSuggestCommand, AgendaSuggestion, FollowupDigestCommand, FollowupDigestPayload } from './types'

const STARTER_TOPICS: readonly [string, string][] = [
  ['Статус текущих задач', 'Синхронизация команды по текущим приоритетам.'],
  ['Планы и риски на неделю', 'Выявление возможных блокеров и договорённости.'],
  ['Открытые вопросы и следующие шаги', 'Фиксация решений и ответственных.'],
]

export function formatRuDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  return match ? `${match[3]}.${match[2]}.${match[1]}` : value
}

export function suggestLocalAgenda(command: AgendaSuggestCommand): AgendaSuggestion {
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

export function buildSandboxDigest(body: FollowupDigestCommand): FollowupDigestPayload {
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
}
