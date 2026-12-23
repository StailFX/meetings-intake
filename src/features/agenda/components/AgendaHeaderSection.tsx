import { DatePicker, TextField } from '@replica/ui'
import { formatDate, type Agenda } from '../../../agendaModel'
import { AgendaHero } from '../styles/primitives'
import { SpaLink } from './AgendaLayout'

const WAVE_BARS = [14, 23, 16, 29, 48, 34, 57, 78, 60, 39, 68, 87, 67, 45, 28, 54, 35, 18, 30, 15]

export function AgendaEditorHero({
  agenda,
  total,
  navigate,
}: {
  agenda: Agenda
  total: number
  navigate?: (path: string) => void
}) {
  return (
    <>
      <SpaLink className="ra-back" href="/agendas" navigate={navigate}>← Все повестки</SpaLink>
      <h1>Повестка встречи</h1>
      <AgendaHero className="ra-hero">
        <h2>{agenda.title.trim() || 'Новая повестка'}</h2>
        <p>{formatDate(agenda.date)} · Тем: {agenda.items.length} · {total} мин</p>
        <div className="ra-wave" aria-hidden="true">
          {WAVE_BARS.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}
        </div>
      </AgendaHero>
    </>
  )
}

export function AgendaMetaFieldset({
  agenda,
  busy,
  onUpdate,
}: {
  agenda: Agenda
  busy: boolean
  onUpdate: (patch: Partial<Agenda>) => void
}) {
  return (
    <fieldset className="ra-box" disabled={busy}>
      <legend>Данные встречи</legend>
      <div className="ra-meta-fields">
        <TextField label="Название" required value={agenda.title} onValueChange={(title) => onUpdate({ title })} />
        <DatePicker label="Дата" required disabled={busy} clearable={false} value={agenda.date} onChange={(date) => { if (date) onUpdate({ date }) }} />
        <TextField label="Бюджет, мин" inputMode="numeric" required value={agenda.budgetMinutes} onValueChange={(budgetMinutes) => onUpdate({ budgetMinutes })} />
      </div>
    </fieldset>
  )
}
