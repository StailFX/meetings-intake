import { ButtonBase } from '@replica/ui'
import { nextMeetingDayMonth } from '../model/dates'
import { question, type View } from '../model/workspaceExample'
import { Icon } from './Icons'

const total = 20
const step = 5

export type AgendaSettings = { minutes: number; onMinutesChange: (value: number) => void }

function TimeDial({ minutes }: { minutes: number }) {
  const progress = minutes / total
  return <svg className="time-dial" viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="80" r="70" stroke="#548674" strokeOpacity=".5" strokeWidth="5" />
    <g strokeLinecap="round">
      {Array.from({ length: total }, (_, i) =>
        <path key={i} transform={`rotate(${i * 360 / total} 80 80)`}
          d={i % step === 0 ? 'M80 21v10' : 'M80 22v4'}
          stroke={i <= minutes ? 'currentColor' : '#9dc3b6'} strokeWidth={i % step === 0 ? 2.8 : 2}
          opacity={i <= minutes || i % step === 0 ? 1 : .65} />)}
      <circle className="time-used" cx="80" cy="80" r="70" pathLength="100" strokeWidth="6"
        stroke="currentColor" strokeDasharray="100 100" strokeDashoffset={100 * (1 - progress)} transform="rotate(-90 80 80)" />
    </g>
    <g className="minute-marker" style={{ transform: `rotate(${360 * progress - 90}deg)` }} fill="currentColor">
      <circle cx="150" cy="80" r="10" opacity=".18"/>
      <circle cx="150" cy="80" r="5.5" stroke="#113e33" strokeWidth="2"/>
    </g>
    <text x="80" y="87" fill="white" fontSize="48" fontWeight="600" textAnchor="middle">{minutes}</text>
    <text x="80" y="108" fill="#d3e2dc" fontSize="17" textAnchor="middle">мин</text>
  </svg>
}

export function Agenda({ open, minutes, onMinutesChange }: AgendaSettings & { open: (view: View) => void }) {
  return <>
    <div className="sheet-heading"><h3>Повестка встречи</h3><span>{nextMeetingDayMonth}</span></div>
    <div className="agenda-details">
      <div className="time-budget">
        <TimeDial minutes={minutes} />
        <div aria-live="polite" aria-atomic="true">
          <small>На обсуждение</small>
          <strong>{minutes} из {total} минут</strong>
          <span>{minutes === total ? 'Всё время занято' : `Осталось ${total - minutes} минут`}</span>
        </div>
        <div className="adjust-time" role="group" aria-label="Время на обсуждение">
          {[-step, step].map(delta => {
            const next = minutes + delta
            const disabled = next < step || next > total
            return <ButtonBase key={delta} aria-disabled={disabled}
              aria-label={delta > 0 ? 'Добавить 5 минут' : 'Убрать 5 минут'}
              onClick={() => { if (!disabled) onMinutesChange(next) }}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d={delta > 0 ? 'M4 10h12M10 4v12' : 'M4 10h12'} stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round"/>
              </svg>
            </ButtonBase>
          })}
        </div>
      </div>
      <div className="agenda-topic">
        <small>Открытый вопрос с планёрки</small>
        <strong>{question}</strong>
      </div>
    </div>
    <ButtonBase className="view-link" onClick={() => open('digest')}>
      <Icon name="back" size={16}/>К сводке
    </ButtonBase>
  </>
}
