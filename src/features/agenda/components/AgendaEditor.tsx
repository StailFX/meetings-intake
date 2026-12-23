import { ConfirmDialog } from '@replica/ui'
import { useEffect, useRef, useState } from 'react'
import { agendaText, isPositiveMinutes, sourceKey, totalMinutes, type Agenda, type AgendaItem, type AgendaSource } from '../../../agendaModel'
import { newRequestId } from '../../../apiClient'
import { useAgendaActions } from '../hooks/useAgendaActions'
import { useAgendaSources } from '../hooks/useAgendaSources'
import { useAgendaSuggest } from '../hooks/useAgendaSuggest'
import type { AgendaHostContext } from '../model/types'
import { AgendaEditorHero, AgendaMetaFieldset } from './AgendaHeaderSection'
import { AgendaPreviewPanel } from './AgendaPreviewPanel'
import { AgendaTopicsFieldset } from './AgendaTopicsFieldset'

export function AgendaEditor({ initial, host }: { initial: Agenda; host?: AgendaHostContext }) {
  const aiParseEnabled = host?.aiParseEnabled ?? true
  const [agenda, setAgenda] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [picker, setPicker] = useState(false)
  const [preview, setPreview] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const [manualTopic, setManualTopic] = useState<string>()
  const previewRef = useRef<HTMLTextAreaElement>(null)
  const mountedRef = useRef(true)
  const dirtyRef = useRef(false)
  const currentAgendaRef = useRef(agenda)
  currentAgendaRef.current = agenda
  const total = totalMinutes(agenda.items)
  const budget = isPositiveMinutes(agenda.budgetMinutes) ? Number(agenda.budgetMinutes) : 0
  const over = budget > 0 ? Math.max(total - budget, 0) : 0
  const text = agendaText(agenda)

  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false } }, [])
  useEffect(() => {
    if (initial.id !== currentAgendaRef.current.id || initial.revision <= currentAgendaRef.current.revision) return
    if (!dirtyRef.current) setAgenda(initial)
    else { setConflict(true); setError('В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.') }
  }, [initial])

  const src = useAgendaSources(host, addTopic, setError)
  const suggest = useAgendaSuggest({
    agenda, total, busy, needsPrefill: src.needsPrefill, aiParseEnabled,
    services: host?.services, sources: src.sources, mountedRef, dirtyRef, currentAgendaRef,
    setAgenda, setStatus, setCopyStatus,
  })
  const actions = useAgendaActions({
    agenda, text, host, busy, setBusy, needsPrefill: src.needsPrefill, suggesting: suggest.suggesting,
    setSuggesting: suggest.setSuggesting, suggestGen: suggest.suggestGen, clearSuggestionState: suggest.clearSuggestionState,
    mountedRef, dirtyRef, previewRef, setAgenda, setStatus, setError, setConflict, setCopyStatus, setPreview, conflict,
  })

  const markDirty = () => { dirtyRef.current = true; setStatus(''); setCopyStatus(''); suggest.setSuggestError('') }
  const update = (patch: Partial<Agenda>) => { markDirty(); setAgenda((current) => ({ ...current, ...patch })) }
  const updateItems = (change: (items: AgendaItem[]) => AgendaItem[]) => { markDirty(); setAgenda((c) => ({ ...c, items: change(c.items) })) }

  function addTopic(source?: AgendaSource) {
    const item: AgendaItem = { id: newRequestId(), title: source?.title ?? '', lead: source?.lead ?? '', minutes: '5', ref: source?.ref ?? null }
    if (!source) setManualTopic(item.id)
    const ref = item.ref
    updateItems((items) => (ref && items.some((other) => other.ref && sourceKey(other.ref) === sourceKey(ref)) ? items : [...items, item]))
  }

  return (
    <>
      <AgendaEditorHero agenda={agenda} total={total} navigate={host?.navigate} />
      <form noValidate onSubmit={(e) => void actions.save(e)} className="ra-grid">
        <div className="ra-stack">
          <AgendaMetaFieldset agenda={agenda} busy={busy} onUpdate={update} />
          <AgendaTopicsFieldset
            agenda={agenda} busy={busy} picker={picker} manualTopic={manualTopic} needsPrefill={src.needsPrefill}
            sources={src.sources} sourceError={src.sourceError} sourceLinks={src.sourceLinks} teamLeads={src.teamLeads}
            meetingNames={src.meetingNames} suggesting={suggest.suggesting} suggestNotice={suggest.suggestNotice}
            suggestError={suggest.suggestError} itemReasons={suggest.itemReasons} setItemReasons={suggest.setItemReasons}
            onTogglePicker={() => setPicker(!picker)} onAddTopic={addTopic} onUpdateItems={updateItems}
            onSuggestDraft={() => void suggest.suggestDraft()} onRetrySources={src.retrySources}
          />
        </div>
        <AgendaPreviewPanel
          agenda={agenda} total={total} budget={budget} over={over} text={text} busy={busy}
          suggesting={suggest.suggesting} conflict={conflict} needsPrefill={src.needsPrefill}
          canNavigate={Boolean(host?.navigate)} preview={preview} previewRef={previewRef}
          error={error} status={status} copyStatus={copyStatus}
          onTogglePreview={() => setPreview(!preview)} onStartMeeting={actions.startMeetingFromAgenda}
          onCopy={() => void actions.copy()} onToggleArchive={() => void actions.toggleArchive()}
          onRequestDelete={() => actions.setConfirmDelete(true)} onReloadSaved={() => void actions.reloadSaved()}
        />
      </form>
      {actions.confirmDelete && (
        <ConfirmDialog
          open onClose={() => { if (!busy) actions.setConfirmDelete(false) }}
          title={`Удалить повестку «${agenda.title.trim() || 'Без названия'}»?`}
          description="Повестка будет удалена без возможности восстановления."
          cancelLabel="Отмена" confirmLabel="Удалить" disabled={busy} onConfirm={() => void actions.removeAgenda()}
        />
      )}
    </>
  )
}
