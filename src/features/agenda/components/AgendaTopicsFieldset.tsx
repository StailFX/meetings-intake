import { Button } from '@replica/ui'
import type { Dispatch, SetStateAction } from 'react'
import { isPositiveMinutes, moveTopic, sourceKey, type Agenda, type AgendaItem, type AgendaSource } from '../../../agendaModel'
import { AgendaSkeletonBar } from '../styles/primitives'
import { SourcePickerDialog } from './SourcePickerDialog'
import { TopicEditor } from './TopicEditor'

type Props = {
  agenda: Agenda
  busy: boolean
  picker: boolean
  manualTopic?: string
  needsPrefill: boolean
  sources: AgendaSource[] | null
  sourceError: boolean
  sourceLinks: Map<string, string>
  teamLeads: string[]
  meetingNames: Map<string, string>
  suggesting: boolean
  suggestNotice: string
  suggestError: string
  itemReasons: Record<string, string>
  setItemReasons: Dispatch<SetStateAction<Record<string, string>>>
  onTogglePicker: () => void
  onAddTopic: (source?: AgendaSource) => void
  onUpdateItems: (change: (items: AgendaItem[]) => AgendaItem[]) => void
  onSuggestDraft: () => void
  onRetrySources: () => void
}

export function AgendaTopicsFieldset(props: Props) {
  const { agenda, busy, picker, manualTopic, needsPrefill, sources, sourceError, sourceLinks } = props
  const { teamLeads, meetingNames, suggesting, suggestNotice, suggestError, itemReasons } = props
  return (
    <fieldset className="ra-box" disabled={busy}>
      <legend>Порядок обсуждения</legend>
      {(needsPrefill || picker) && sources === null && !sourceError && (
        <div role="status" className="ra-skeleton-stack" aria-busy="true">
          <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
          <span className="ra-sr-only">Загружаем вопросы и поручения…</span>
        </div>
      )}
      {!needsPrefill && agenda.items.length === 0 && <p>Начните со своей темы, открытого вопроса или поручения с прошлой встречи.</p>}
      <ol className="ra-topics">
        {agenda.items.map((item, index) => (
          <TopicEditor
            key={item.id} autoFocus={manualTopic === item.id} item={item} index={index} count={agenda.items.length}
            reason={itemReasons[item.id]} teamLeads={teamLeads} meetingNames={meetingNames}
            sourceHref={item.ref ? sourceLinks.get(sourceKey(item.ref)) : undefined}
            update={(patch) => props.onUpdateItems((items) => items.map((t) => (t.id === item.id ? { ...t, ...patch } : t)))}
            move={(delta) => props.onUpdateItems((items) => moveTopic(items, item.id, delta))}
            remove={() => {
              props.onUpdateItems((items) => items.filter((t) => t.id !== item.id))
              props.setItemReasons((prev) => { if (!Object.hasOwn(prev, item.id)) return prev; const next = { ...prev }; delete next[item.id]; return next })
            }}
          />
        ))}
      </ol>
      <div className="ra-actions">
        <Button type="button" variant="secondary" className="ra-alt" onClick={() => props.onAddTopic()}>Добавить свою тему</Button>
        <Button type="button" variant="secondary" className="ra-alt" aria-expanded={picker} onClick={props.onTogglePicker}>
          {picker ? 'Скрыть прошлые встречи' : 'Выбрать из прошлых встреч'}
        </Button>
        <Button
          type="button" variant="secondary" className="ra-alt" loading={suggesting}
          disabled={busy || suggesting || needsPrefill || !isPositiveMinutes(agenda.budgetMinutes)}
          onClick={props.onSuggestDraft}
        >
          Собрать черновик повестки
        </Button>
      </div>
      {suggestNotice && <p className="ra-suggest-note" role="status">{suggestNotice}</p>}
      {suggestError && <p className="ra-suggest-note" role="alert">{suggestError}</p>}
      {(picker || needsPrefill) && sourceError && (
        <p role="alert">Не удалось загрузить вопросы и поручения.{' '}
          <Button type="button" variant="secondary" className="ra-alt" onClick={props.onRetrySources}>Повторить</Button>
        </p>
      )}
      {picker && sources && <SourcePickerDialog added={agenda.items} sources={sources} onAdd={props.onAddTopic} />}
    </fieldset>
  )
}
