import { Combobox, DatePicker, TextField, type ComboboxOption } from '@replica/ui'
import { todayInZone } from '../model/format'
import type { MeetingErrors, MeetingField } from '../model/types'
import { TeamParticipantChips } from './TeamParticipantChips'

type Props = {
  audioMode: boolean; busy: boolean; title: string; setTitle: (v: string) => void
  participants: string; setParticipants: (v: string) => void; teamMembers: readonly string[]
  meetingDate: string; setMeetingDate: (v: string) => void; dateTouched: boolean
  setDateTouched: (v: boolean) => void; hasPrevious: boolean; timeZone: string
  setTimeZone: (v: string) => void; zones: ComboboxOption[]; hydrateZones: () => void
  errors: MeetingErrors; onFieldChange: (field: MeetingField) => void
}

export function MeetingFormDetails(p: Props) {
  const { audioMode, busy, title, participants, teamMembers, meetingDate, dateTouched, hasPrevious, timeZone, zones, errors } = p
  const titleField = (
    <TextField
      label="Название" maxLength={200} required={audioMode} placeholder="Например, Еженедельная планёрка"
      hint={audioMode ? undefined : 'Обязательно для сохранения встречи.'}
      value={title} error={errors.title} onValueChange={(v) => { p.setTitle(v); p.onFieldChange('title') }}
    />
  )
  const participantsField = (
    <div>
      <TextField
        label="Участники для протокола" value={participants} placeholder="Анна, Олег"
        hint={audioMode ? 'Имена через запятую' : 'Введите имена через запятую или выберите коллег ниже.'}
        onValueChange={(v) => { p.setParticipants(v); p.onFieldChange('transcript') }}
      />
      <TeamParticipantChips
        teamMembers={teamMembers} value={participants} disabled={busy}
        onChange={(next) => { p.setParticipants(next); p.onFieldChange('transcript') }}
      />
    </div>
  )

  return (
    <div className="ri-stack ri-details">
      {audioMode ? <div className="ri-grid-2">{titleField}{participantsField}</div> : titleField}
      <div className="ri-grid-2" onFocusCapture={p.hydrateZones} onPointerDownCapture={p.hydrateZones}>
        <DatePicker
          label="Дата встречи" required clearable={false} disabled={busy} today={todayInZone(timeZone)}
          value={meetingDate} error={errors.meetingDate}
          onChange={(v) => { if (v) { p.setDateTouched(true); p.setMeetingDate(v); p.onFieldChange('meetingDate') } }}
        />
        <Combobox
          label="Часовой пояс" required disabled={busy} options={zones} maxResults={zones.length}
          value={timeZone} error={errors.timeZone}
          onChange={(v) => {
            p.setTimeZone(v)
            if (!dateTouched && !hasPrevious) p.setMeetingDate(todayInZone(v))
            p.onFieldChange('timeZone')
          }}
        />
      </div>
      {!audioMode && participantsField}
    </div>
  )
}
