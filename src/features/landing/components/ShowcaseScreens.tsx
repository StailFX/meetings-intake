import { ButtonBase } from '@replica/ui'
import { meetingDayMonth, meetingRangeLabel } from '../model/dates'
import { question, underway, waiting, type Example, type View } from '../model/workspaceExample'
import type { AgendaSettings } from './AgendaExample'
import { Icon } from './Icons'

export type TaskProps = { example: Example; onReturn: () => void }
export type ShowcaseProps = TaskProps & AgendaSettings
export type WorkspaceProps = ShowcaseProps & { open: (view: View) => void }

export function Owner({ name }: { name: string }) {
  return <span className="owner"><b aria-hidden="true">{name[0]}</b>{name}</span>
}

function CurrentTask({ example, onReturn }: TaskProps) {
  return <div className="current-task">
    <div className="task-top">
      <span className="tag" data-phase={example.step}>{example.status}</span>
      <ButtonBase onClick={onReturn}><Icon name="up" size={16} />К поручению</ButtonBase>
    </div>
    <strong>{example.task}</strong>
    <div className="task-meta"><Owner name={example.owner} /><span>{example.day}</span></div>
  </div>
}

export function Digest({ example, onReturn, open }: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Сводка команды</h3><span>{meetingRangeLabel}</span></div>
    <CurrentTask example={example} onReturn={onReturn} />
    <div className="stats">
      <div>
        <Icon name="calendar" />
        <div><strong>Ближайшие сроки</strong> <b>{example.upcoming}</b>
          <p>{underway.owner} · {underway.task}</p>
        </div>
        <span>{underway.day}</span>
      </div>
      <div>
        <Icon name="clock" />
        <div><strong>Без подтверждения</strong> <b>{example.awaiting}</b>
          <p>{waiting.owner} · {waiting.task}</p>
        </div>
        <span>{waiting.day}</span>
      </div>
      <div>
        <Icon name="question" />
        <div><strong>Открытые вопросы</strong> <b>1</b><p>{question}</p></div>
        <ButtonBase className="view-link" onClick={() => open('agenda')}>
          В повестку<Icon name="arrow" size={16} />
        </ButtonBase>
      </div>
    </div>
  </>
}

export function Board(props: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Доска поручений</h3><span>{meetingDayMonth}</span></div>
    <CurrentTask {...props} />
    <div className="board-rows">
      {([['Ожидают ответа', waiting], ['В работе', underway]] as const).map(([status, task]) =>
        <div key={status}>
          <div className="lane"><i />{status}</div>
          <div className="ticket"><strong>{task.task}</strong><Owner name={task.owner} /><span>{task.day}</span></div>
        </div>)}
    </div>
  </>
}
