import { useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { AgendaSuggestCommand } from '../apiClient'
import { isPositiveMinutes, sourceKey, type Agenda, type AgendaSource } from '../agendaModel'
import { dateToday, emptySources } from './agendaFormat'
import { formatSuggestionNotice, prepareSuggestedItems, suggestFromLocalSources } from './agendaLocalSuggest'
import type { AgendaHostServices } from './types'

type Params = {
  agenda: Agenda
  total: number
  busy: boolean
  needsPrefill: boolean
  aiParseEnabled: boolean
  services?: AgendaHostServices
  sources: AgendaSource[] | null
  mountedRef: MutableRefObject<boolean>
  dirtyRef: MutableRefObject<boolean>
  currentAgendaRef: MutableRefObject<Agenda>
  setAgenda: Dispatch<SetStateAction<Agenda>>
  setStatus: (value: string) => void
  setCopyStatus: (value: string) => void
}

export function useAgendaSuggest({
  agenda,
  total,
  busy,
  needsPrefill,
  aiParseEnabled,
  services,
  sources,
  mountedRef,
  dirtyRef,
  currentAgendaRef,
  setAgenda,
  setStatus,
  setCopyStatus,
}: Params) {
  const [suggesting, setSuggesting] = useState(false)
  const [suggestNotice, setSuggestNotice] = useState('')
  const [suggestError, setSuggestError] = useState('')
  const [itemReasons, setItemReasons] = useState<Record<string, string>>({})
  const suggestGen = useRef(0)

  async function suggestDraft() {
    if (busy || suggesting || needsPrefill || !isPositiveMinutes(agenda.budgetMinutes)) return
    const currentBudget = Number(agenda.budgetMinutes)
    const hasItems = agenda.items.length > 0
    const remaining = hasItems ? currentBudget - total : currentBudget
    setSuggestNotice(''); setSuggestError(''); setStatus(''); setCopyStatus('')
    if (remaining < 5) {
      setSuggestNotice(
        hasItems
          ? 'Для новых тем осталось меньше 5 минут — увеличьте бюджет или удалите лишние темы.'
          : 'Для подбора черновика укажите бюджет не меньше 5 минут.',
      )
      return
    }
    const excludeRefs = agenda.items.flatMap((item) =>
      item.ref ? [{ kind: item.ref.kind, id: item.ref.id, meetingId: item.ref.meetingId }] : [],
    )
    const command: AgendaSuggestCommand = {
      budgetMinutes: Math.min(remaining, 480),
      date: /^\d{4}-\d{2}-\d{2}$/.test(agenda.date) ? agenda.date : dateToday(),
      title: agenda.title.trim().slice(0, 300),
      mode: aiParseEnabled ? 'live' : 'manual',
      excludeRefs,
    }
    const gen = ++suggestGen.current
    setSuggesting(true)
    try {
      const suggestion = services?.suggestAgenda
        ? await services.suggestAgenda(command)
        : suggestFromLocalSources(command, sources ?? emptySources)
      if (!mountedRef.current || suggestGen.current !== gen) return
      const { uniqueAdded, nextReasons } = prepareSuggestedItems(currentAgendaRef.current.items, suggestion)
      dirtyRef.current = true
      setAgenda((current) => {
        const currentRefs = new Set(current.items.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
        const stillUnique = uniqueAdded.filter((item) => !item.ref || !currentRefs.has(sourceKey(item.ref)))
        return {
          ...current,
          title: current.title.trim() ? current.title : suggestion.title,
          items: stillUnique.length ? [...current.items, ...stillUnique] : current.items,
        }
      })
      if (Object.keys(nextReasons).length) setItemReasons((prev) => ({ ...prev, ...nextReasons }))
      setSuggestNotice(formatSuggestionNotice(uniqueAdded.length, suggestion, aiParseEnabled))
    } catch (err) {
      if (!mountedRef.current || suggestGen.current !== gen) return
      setSuggestError(err instanceof Error && err.message ? err.message : 'Не удалось собрать черновик повестки.')
    } finally {
      if (mountedRef.current && suggestGen.current === gen) setSuggesting(false)
    }
  }

  function clearSuggestionState() {
    setItemReasons({})
    setSuggestNotice('')
    setSuggestError('')
  }

  return {
    suggesting,
    setSuggesting,
    suggestNotice,
    suggestError,
    setSuggestError,
    itemReasons,
    setItemReasons,
    suggestGen,
    suggestDraft,
    clearSuggestionState,
  }
}
