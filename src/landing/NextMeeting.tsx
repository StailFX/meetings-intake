import { Button } from '@replica/ui'
import { Icon } from './Icons'
import { question } from './workspaceExample'

const events = [
  { day: 14, title: 'Обсудили запуск', icon: 'wave' },
  { day: 16, title: 'Смета готова', icon: 'check' },
  { day: 18, title: question, icon: 'calendar' },
] as const

export function NextMeeting({ showAgenda }: { showAgenda: () => void }) {
  return <section className="next-meeting" aria-labelledby="agenda-heading">
    <div className="section-width split">
      <div>
        <div className="kicker"><Icon name="calendar" />Следующая встреча</div>
        <h2 id="agenda-heading">В повестке — то, что <em>ещё нужно решить</em></h2>
        <p>На планёрке договорились подготовить смету. Анна закончила работу. Вопрос о бюджете остался открытым.</p>
        <Button className="agenda-link" onClick={showAgenda} iconRight={<Icon name="arrow" size={18}/>}>Показать повестку</Button>
      </div>
      <ol className="timeline">
        {events.map(({ day, title, icon }) =>
          <li key={day}>
            <span className="milestone"><Icon name={icon} size={26}/></span>
            <div>
              <time dateTime={`2026-12-${day}`}>{day} декабря</time>
              <strong>{title}</strong>
            </div>
          </li>)}
      </ol>
    </div>
  </section>
}
