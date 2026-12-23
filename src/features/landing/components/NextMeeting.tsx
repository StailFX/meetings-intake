import { Button } from '@replica/ui'
import { meetingDate, meetingDayMonth, nextMeetingDate, nextMeetingDayMonth } from '../model/dates'
import { meeting, question } from '../model/workspaceExample'
import { Icon } from './Icons'

export function NextMeeting({ showAgenda, minutes }: { showAgenda: () => void; minutes: number }) {
  return <section className="next-meeting" aria-labelledby="agenda-heading">
    <div className="section-width split">
      <div>
        <div className="kicker"><Icon name="calendar" />Следующая встреча</div>
        <h2 id="agenda-heading">Начните с того, <em>что не решили</em></h2>
        <p>На планёрке обсудили бюджет, но так и не выбрали, кто его согласует. Перенесите вопрос в повестку и выделите время на решение.</p>
        <Button className="agenda-link" onClick={showAgenda} iconRight={<Icon name="arrow" size={18}/>}>Показать повестку</Button>
      </div>
      <ol className="timeline">
        <li>
          <span className="milestone"><Icon name="wave" size={26}/></span>
          <div><time dateTime={meetingDate}>{meetingDayMonth}</time><strong>{meeting}</strong></div>
        </li>
        <li>
          <span className="milestone"><Icon name="question" size={26}/></span>
          <div><span>Открытый вопрос</span><strong>{question}</strong></div>
        </li>
        <li>
          <span className="milestone"><Icon name="calendar" size={26}/></span>
          <div><time dateTime={nextMeetingDate}>{nextMeetingDayMonth}</time><strong>{minutes} минут в повестке</strong></div>
        </li>
      </ol>
    </div>
  </section>
}
