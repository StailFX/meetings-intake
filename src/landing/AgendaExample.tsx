import { ButtonBase } from '@replica/ui'
import { Icon } from './Icons'
import { question, type View } from './workspaceExample'

function TimeDial() {
  return <svg className="time-dial" viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="80" r="70" stroke="#548674" strokeOpacity=".5" strokeWidth="5" />
    <g strokeLinecap="round">
      {Array.from({ length: 20 }, (_, i) =>
        <path key={i} transform={`rotate(${i * 18} 80 80)`}
          d={i % 5 === 0 ? 'M80 21v10' : 'M80 22v4'}
          stroke={i <= 5 ? 'currentColor' : '#9dc3b6'} strokeWidth={i % 5 === 0 ? 2.8 : 2}
          opacity={i <= 5 || i % 5 === 0 ? 1 : .65} />)}
      <circle className="time-used" cx="80" cy="80" r="70" pathLength="100" strokeWidth="6"
        stroke="currentColor" strokeDasharray="25 75" transform="rotate(-90 80 80)" />
    </g>
    <g className="minute-marker" fill="currentColor">
      <circle cx="150" cy="80" r="10" opacity=".18"/>
      <circle cx="150" cy="80" r="5.5" stroke="#113e33" strokeWidth="2"/>
    </g>
    <text x="80" y="87" fill="white" fontSize="48" fontWeight="600" textAnchor="middle">5</text>
    <text x="80" y="108" fill="#d3e2dc" fontSize="17" textAnchor="middle">мин</text>
  </svg>
}

export function Agenda({ open }: { open: (view: View) => void }) {
  return <>
    <div className="sheet-heading"><h3>Повестка встречи</h3><span>18 декабря</span></div>
    <div className="agenda-details">
      <div className="time-budget">
        <TimeDial />
        <div>
          <small>На обсуждение</small>
          <strong>5 из 20 минут</strong>
          <span>Осталось 15 минут</span>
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
