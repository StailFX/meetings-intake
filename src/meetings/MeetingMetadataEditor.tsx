import { Button, Combobox, DatePicker, TextField, type ComboboxOption } from '@replica/ui'
import type { FormEvent } from 'react'
import { todayInZone } from './meetingFormat'
import { TeamParticipantChips } from './MeetingParticipantsEditor'
import { ImportCard } from './meetingsPrimitives'

export function MeetingMetadataEditor({
  busy,
  metaTitle,
  setMetaTitle,
  metaDate,
  setMetaDate,
  metaZone,
  setMetaZone,
  metaZones,
  participantInput,
  setParticipantInput,
  teamMembers,
  onSubmit,
  onCancel,
}: {
  busy: boolean
  metaTitle: string
  setMetaTitle: (v: string) => void
  metaDate: string
  setMetaDate: (v: string) => void
  metaZone: string
  setMetaZone: (v: string) => void
  metaZones: ComboboxOption[]
  participantInput: string
  setParticipantInput: (v: string) => void
  teamMembers: readonly string[]
  onSubmit: (e: FormEvent) => void
  onCancel: () => void
}) {
  return (
    <ImportCard className="ri-card" aria-label="Метаданные встречи">
      <h2>Метаданные встречи</h2>
      <p className="ri-muted">Название, дата и участники обновляются без пересоздания ревизии расшифровки — ссылки на цитаты сохраняются.</p>
      <form noValidate className="ri-stack" onSubmit={onSubmit}>
        <TextField label="Название" required maxLength={200} disabled={busy} value={metaTitle} onValueChange={setMetaTitle} />
        <div className="ri-grid-2">
          <DatePicker
            label="Дата встречи"
            required
            clearable={false}
            disabled={busy}
            today={todayInZone(metaZone)}
            value={metaDate}
            onChange={(value) => { if (value) setMetaDate(value) }}
          />
          <Combobox
            label="Часовой пояс"
            required
            disabled={busy}
            options={metaZones}
            maxResults={metaZones.length}
            value={metaZone}
            onChange={setMetaZone}
          />
        </div>
        <div>
          <TextField label="Участники для протокола" disabled={busy} value={participantInput} onValueChange={setParticipantInput} />
          <TeamParticipantChips teamMembers={teamMembers} value={participantInput} disabled={busy} onChange={setParticipantInput} />
        </div>
        <div className="ri-actions">
          <Button type="submit" loading={busy}>Сохранить метаданные</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Отмена</Button>
        </div>
      </form>
    </ImportCard>
  )
}
