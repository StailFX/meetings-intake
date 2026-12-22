import { Button, ButtonBase, TextField } from '@replica/ui'
import { routeHref } from '../releaseRuntime'
import type { AgendaItem } from '../agendaModel'
import { AgendaTopicItem } from './agendaPrimitives'

type TopicEditorProps = {
  autoFocus: boolean
  item: AgendaItem
  index: number
  count: number
  reason?: string
  sourceHref?: string
  teamLeads?: string[]
  meetingNames: Map<string, string>
  update: (patch: Partial<AgendaItem>) => void
  move: (delta: -1 | 1) => void
  remove: () => void
}

export function TopicEditor({
  autoFocus,
  item,
  index,
  count,
  reason,
  teamLeads,
  meetingNames,
  sourceHref,
  update,
  move,
  remove,
}: TopicEditorProps) {
  const title = item.title.trim() || `Тема ${index + 1}`
  return (
    <AgendaTopicItem className="ra-topic">
      <span className="ra-number" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="ra-topic-fields">
        <TextField
          autoFocus={autoFocus}
          label="Тема"
          required
          value={item.title}
          onValueChange={(next) => update({ title: next })}
        />
        {item.ref && (
          <span className="ra-source">
            Из встречи «{meetingNames.get(item.ref.meetingId) ?? item.ref.meetingId}» ·{' '}
            {item.ref.kind === 'question' ? 'вопрос' : 'поручение'}{' '}
            {sourceHref && <a href={routeHref(sourceHref)} target="_blank" rel="noreferrer">Открыть исходную реплику</a>}
          </span>
        )}
        {reason && <span className="ra-source ra-reason">{reason}</span>}
        <TextField
          label="Ведущий"
          value={item.lead}
          placeholder="Не назначен"
          onValueChange={(lead) => update({ lead })}
        />
        <TextField
          label="Минуты"
          inputMode="numeric"
          required
          value={item.minutes}
          onValueChange={(minutes) => update({ minutes })}
        />
        {teamLeads && teamLeads.length > 0 && (
          <div className="ra-lead-chips" role="group" aria-label={`Выбрать ведущего для темы ${index + 1}`}>
            {teamLeads.map((name) => {
              const selected = item.lead.trim().toLocaleLowerCase('ru') === name.toLocaleLowerCase('ru')
              return (
                <ButtonBase
                  key={name}
                  type="button"
                  className="ra-lead-chip"
                  aria-pressed={selected}
                  onClick={() => update({ lead: selected ? '' : name })}
                >
                  {name}
                </ButtonBase>
              )
            })}
          </div>
        )}
      </div>
      <div className="ra-topic-actions">
        <Button type="button" variant="secondary" className="ra-alt" onClick={() => move(-1)} disabled={index === 0} aria-label={`Выше: ${title}`}>
          ↑ <span>Выше</span>
        </Button>
        <Button type="button" variant="secondary" className="ra-alt" onClick={() => move(1)} disabled={index === count - 1} aria-label={`Ниже: ${title}`}>
          ↓ <span>Ниже</span>
        </Button>
        <Button type="button" variant="secondary" className="ra-alt ra-delete" onClick={remove} aria-label={`Удалить: ${title}`}>
          Удалить
        </Button>
      </div>
    </AgendaTopicItem>
  )
}
