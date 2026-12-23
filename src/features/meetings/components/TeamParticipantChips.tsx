import { ButtonBase } from '@replica/ui'
import { participantNames } from '../../../participantNames'
import { toggleParticipantInList } from '../model/format'

export function TeamParticipantChips({
  teamMembers,
  value,
  disabled,
  onChange,
}: {
  teamMembers: readonly string[]
  value: string
  disabled?: boolean
  onChange: (next: string) => void
}) {
  if (!teamMembers.length) return null
  const selected = new Set(participantNames(value).map((n) => n.toLocaleLowerCase('ru')))
  return (
    <div className="ri-member-chips" role="group" aria-label="Участники команды">
      <span className="ri-member-chips-label">Команда:</span>
      {teamMembers.map((name) => {
        const active = selected.has(name.toLocaleLowerCase('ru'))
        return (
          <ButtonBase
            key={name}
            type="button"
            className="ri-member-chip"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(toggleParticipantInList(value, name))}
          >
            {active ? `✓ ${name}` : `+ ${name}`}
          </ButtonBase>
        )
      })}
    </div>
  )
}
