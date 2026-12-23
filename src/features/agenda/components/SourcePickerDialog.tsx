import { Button, SearchField } from '@replica/ui'
import { useState } from 'react'
import { sourceKey, type AgendaItem, type AgendaSource } from '../../../agendaModel'

export function SourcePickerDialog({
  added,
  sources,
  onAdd,
}: {
  added: AgendaItem[]
  sources: AgendaSource[]
  onAdd: (source: AgendaSource) => void
}) {
  const [search, setSearch] = useState('')
  const existing = new Set(added.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
  const query = search.trim().toLocaleLowerCase('ru')
  const results = sources.filter((source) =>
    `${source.title} ${source.meeting}`.toLocaleLowerCase('ru').includes(query),
  )

  return (
    <div className="ra-picker">
      <SearchField label="Поиск по теме или встрече" value={search} onValueChange={setSearch} />
      {results.length === 0 && <p>Подходящих вопросов или поручений нет.</p>}
      <ul className="ra-list">
        {results.map((source) => {
          const alreadyAdded = existing.has(sourceKey(source.ref))
          return (
            <li key={sourceKey(source.ref)}>
              <div>
                <strong>{source.title}</strong>
                <span>
                  {source.ref.kind === 'question' ? 'Вопрос' : 'Поручение'} · {source.meeting}
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="ra-alt"
                disabled={alreadyAdded}
                onClick={() => onAdd(source)}
                aria-label={alreadyAdded ? `Добавлено: ${source.title}` : `Добавить: ${source.title}`}
              >
                {alreadyAdded ? 'Добавлено' : 'Добавить'}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
