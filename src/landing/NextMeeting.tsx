import { Button } from '@replica/ui'
import { Icon } from './Icons'
import { meeting, question } from './workspaceExample'

export function NextMeeting({ showAgenda, minutes }: { showAgenda: () => void; minutes: number }) {
  return <section className="next-meeting" aria-labelledby="agenda-heading">
    <div className="section-width split">
      <div>
        <div className="kicker"><Icon name="calendar" />Следующая встреча</div>
        <h2 id="agenda-heading">Начните с того, <em>что не решили</em></h2>
        <p>Не тратьте начало встречи на поиски в чате. Перенесите открытый вопрос из протокола в повестку и выделите время на обсуждение.</p>
        <Button className="agenda-link" onClick={showAgenda} iconRight={<Icon name="arrow" size={18}/>}>Показать повестку</Button>
      </div>
      <ol className="timeline">
        <li>
          <span className="milestone"><Icon name="wave" size={26}/></span>
          <div><time dateTime="2026-12-15">15 декабря</time><strong>{meeting}</strong></div>
        </li>
        <li>
          <span className="milestone"><Icon name="question" size={26}/></span>
          <div><span>Открытый вопрос</span><strong>{question}</strong></div>
        </li>
        <li>
          <span className="milestone"><Icon name="calendar" size={26}/></span>
          <div><time dateTime="2026-12-18">18 декабря</time><strong>{minutes} минут в повестке</strong></div>
        </li>
      </ol>
    </div>
  </section>
}
