import { Button, ConfirmDialog } from '@replica/ui'
import { useEffect, useRef, useState } from 'react'
import { newRequestId } from '../apiClient'
import { agendaText, isPositiveMinutes, moveTopic, sourceKey, totalMinutes, type Agenda, type AgendaItem, type AgendaSource } from '../agendaModel'
import { AgendaEditorHero, AgendaMetaFieldset } from './AgendaHeaderSection'
import { AgendaPreviewPanel } from './AgendaPreviewPanel'
import { AgendaSkeletonBar } from './agendaPrimitives'
import { SourcePickerDialog } from './SourcePickerDialog'
import { TopicEditor } from './TopicEditor'
import type { AgendaHostContext } from './types'
import { useAgendaActions } from './useAgendaActions'
import { useAgendaSources } from './useAgendaSources'
import { useAgendaSuggest } from './useAgendaSuggest'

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

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (initial.id === currentAgendaRef.current.id && initial.revision > currentAgendaRef.current.revision) {
      if (!dirtyRef.current) setAgenda(initial)
      else {
        setConflict(true)
        setError('В другой вкладке уже сохранена более новая версия. Твои правки остаются на экране.')
      }
    }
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

  function update(patch: Partial<Agenda>) {
    dirtyRef.current = true; setStatus(''); setCopyStatus(''); suggest.setSuggestError('')
    setAgenda((current) => ({ ...current, ...patch }))
  }

  function updateItems(change: (items: AgendaItem[]) => AgendaItem[]) {
    dirtyRef.current = true; setStatus(''); setCopyStatus(''); suggest.setSuggestError('')
    setAgenda((current) => ({ ...current, items: change(current.items) }))
  }

  function addTopic(source?: AgendaSource) {
    const item: AgendaItem = { id: newRequestId(), title: source?.title ?? '', lead: source?.lead ?? '', minutes: '5', ref: source?.ref ?? null }
    if (!source) setManualTopic(item.id)
    const ref = item.ref
    updateItems((items) =>
      ref && items.some((other) => other.ref && sourceKey(other.ref) === sourceKey(ref)) ? items : [...items, item],
    )
  }

  return (
    <>
      <AgendaEditorHero agenda={agenda} total={total} navigate={host?.navigate} />
      <form noValidate onSubmit={(e) => void actions.save(e)} className="ra-grid">
        <div className="ra-stack">
          <AgendaMetaFieldset agenda={agenda} busy={busy} onUpdate={update} />
          <fieldset className="ra-box" disabled={busy}>
            <legend>Порядок обсуждения</legend>
            {(src.needsPrefill || picker) && src.sources === null && !src.sourceError && (
              <div role="status" className="ra-skeleton-stack" aria-busy="true">
                <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
                <span className="ra-sr-only">Загружаем вопросы и поручения…</span>
              </div>
            )}
            {!src.needsPrefill && agenda.items.length === 0 && <p>Начните со своей темы, открытого вопроса или поручения с прошлой встречи.</p>}
            <ol className="ra-topics">
              {agenda.items.map((item, index) => (
                <TopicEditor key={item.id} autoFocus={manualTopic === item.id} item={item} index={index} count={agenda.items.length}
                  reason={suggest.itemReasons[item.id]} teamLeads={src.teamLeads} meetingNames={src.meetingNames}
                  sourceHref={item.ref ? src.sourceLinks.get(sourceKey(item.ref)) : undefined}
                  update={(patch) => updateItems((items) => items.map((t) => (t.id === item.id ? { ...t, ...patch } : t)))}
                  move={(delta) => updateItems((items) => moveTopic(items, item.id, delta))}
                  remove={() => {
                    updateItems((items) => items.filter((t) => t.id !== item.id))
                    suggest.setItemReasons((prev) => { if (!Object.hasOwn(prev, item.id)) return prev; const next = { ...prev }; delete next[item.id]; return next })
                  }} />
              ))}
            </ol>
            <div className="ra-actions">
              <Button type="button" variant="secondary" className="ra-alt" onClick={() => addTopic()}>Добавить свою тему</Button>
              <Button type="button" variant="secondary" className="ra-alt" aria-expanded={picker} onClick={() => setPicker(!picker)}>
                {picker ? 'Скрыть прошлые встречи' : 'Выбрать из прошлых встреч'}
              </Button>
              <Button type="button" variant="secondary" className="ra-alt" loading={suggest.suggesting}
                disabled={busy || suggest.suggesting || src.needsPrefill || !isPositiveMinutes(agenda.budgetMinutes)}
                onClick={() => void suggest.suggestDraft()}>
                Собрать черновик повестки
              </Button>
            </div>
            {suggest.suggestNotice && <p className="ra-suggest-note" role="status">{suggest.suggestNotice}</p>}
            {suggest.suggestError && <p className="ra-suggest-note" role="alert">{suggest.suggestError}</p>}
            {(picker || src.needsPrefill) && src.sourceError && <p role="alert">Не удалось загрузить вопросы и поручения.{' '}
              <Button type="button" variant="secondary" className="ra-alt" onClick={src.retrySources}>Повторить</Button>
            </p>}
            {picker && src.sources && <SourcePickerDialog added={agenda.items} sources={src.sources} onAdd={addTopic} />}
          </fieldset>
        </div>
        <AgendaPreviewPanel agenda={agenda} total={total} budget={budget} over={over} text={text}
          busy={busy} suggesting={suggest.suggesting} conflict={conflict} needsPrefill={src.needsPrefill}
          canNavigate={Boolean(host?.navigate)} preview={preview} previewRef={previewRef}
          error={error} status={status} copyStatus={copyStatus}
          onTogglePreview={() => setPreview(!preview)} onStartMeeting={actions.startMeetingFromAgenda}
          onCopy={() => void actions.copy()} onToggleArchive={() => void actions.toggleArchive()}
          onRequestDelete={() => actions.setConfirmDelete(true)} onReloadSaved={() => void actions.reloadSaved()} />
      </form>
      {actions.confirmDelete && (
        <ConfirmDialog open onClose={() => { if (!busy) actions.setConfirmDelete(false) }}
          title={`Удалить повестку «${agenda.title.trim() || 'Без названия'}»?`}
          description="Повестка будет удалена без возможности восстановления."
          cancelLabel="Отмена" confirmLabel="Удалить" disabled={busy} onConfirm={() => void actions.removeAgenda()} />
      )}
    </>
  )
}
