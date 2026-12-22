import { Combobox, DatePicker, TextField, type ComboboxOption } from '@replica/ui'
import { todayInZone } from './meetingFormat'
import { TeamParticipantChips } from './MeetingParticipantsEditor'
import type { MeetingErrors, MeetingField } from './types'

type Props = {
  audioMode: boolean
  busy: boolean
  title: string
  setTitle: (v: string) => void
  participants: string
  setParticipants: (v: string) => void
  teamMembers: readonly string[]
  meetingDate: string
  setMeetingDate: (v: string) => void
  dateTouched: boolean
  setDateTouched: (v: boolean) => void
  hasPrevious: boolean
  timeZone: string
  setTimeZone: (v: string) => void
  zones: ComboboxOption[]
  hydrateZones: () => void
  errors: MeetingErrors
  onFieldChange: (field: MeetingField) => void
}

export function MeetingFormDetails({
  audioMode,
  busy,
  title,
  setTitle,
  participants,
  setParticipants,
  teamMembers,
  meetingDate,
  setMeetingDate,
  dateTouched,
  setDateTouched,
  hasPrevious,
  timeZone,
  setTimeZone,
  zones,
  hydrateZones,
  errors,
  onFieldChange,
}: Props) {
  const titleField = (
    <TextField
      label="Название"
      maxLength={200}
      required={audioMode}
      placeholder="Например, Еженедельная планёрка"
      hint={audioMode ? undefined : 'Обязательно для сохранения встречи.'}
      value={title}
      error={errors.title}
      onValueChange={(v) => { setTitle(v); onFieldChange('title') }}
    />
  )
  const participantsField = (
    <div>
      <TextField
        label="Участники для протокола"
        value={participants}
        placeholder="Анна, Олег"
        hint={audioMode ? 'Имена через запятую' : 'Введите имена через запятую или выберите коллег ниже.'}
        onValueChange={(v) => { setParticipants(v); onFieldChange('transcript') }}
      />
      <TeamParticipantChips
        teamMembers={teamMembers}
        value={participants}
        disabled={busy}
        onChange={(next) => { setParticipants(next); onFieldChange('transcript') }}
      />
    </div>
  )

  return (
    <div className="ri-stack ri-details">
      {audioMode ? <div className="ri-grid-2">{titleField}{participantsField}</div> : titleField}
      <div className="ri-grid-2" onFocusCapture={hydrateZones} onPointerDownCapture={hydrateZones}>
        <DatePicker
          label="Дата встречи"
          required
          clearable={false}
          disabled={busy}
          today={todayInZone(timeZone)}
          value={meetingDate}
          error={errors.meetingDate}
          onChange={(v) => { if (v) { setDateTouched(true); setMeetingDate(v); onFieldChange('meetingDate') } }}
        />
        <Combobox
          label="Часовой пояс"
          required
          disabled={busy}
          options={zones}
          maxResults={zones.length}
          value={timeZone}
          error={errors.timeZone}
          onChange={(v) => {
            setTimeZone(v)
            if (!dateTouched && !hasPrevious) setMeetingDate(todayInZone(v))
            onFieldChange('timeZone')
          }}
        />
      </div>
      {!audioMode && participantsField}
    </div>
  )
}
