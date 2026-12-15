import { ButtonBase } from '@replica/ui'
import { Icon } from './Icons'
import { question, type View } from './workspaceExample'

export function Agenda({ open }: { open: (view: View) => void }) {
  return <>
    <div className="sheet-heading"><h3>Повестка встречи</h3><span>18 декабря</span></div>
    <div className="agenda-details">
      <div className="time-budget">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" stroke="#437364" />
          <circle className="time-used" cx="60" cy="60" r="52" pathLength="100"
            stroke="currentColor" strokeDasharray="25 75" transform="rotate(-90 60 60)" />
          <path d="M60 38V60L76 69" stroke="white" strokeWidth="4" />
        </svg>
        <div>
          <small>Время на обсуждение</small>
          <strong>5 из 20 минут</strong>
          <span>Осталось 15 минут</span>
        </div>
      </div>
      <div className="agenda-topic">
        <small>Открытый вопрос с планёрки</small>
        <strong>{question}</strong>
        <span className="tag">5 минут</span>
      </div>
    </div>
    <ButtonBase className="view-link" onClick={() => open('digest')}>
      <Icon name="back" size={16}/>К сводке
    </ButtonBase>
  </>
}
