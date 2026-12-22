import { ButtonBase, ReplicaMark } from '@replica/ui'
import { meeting, question, underway, waiting, type Example, type View } from './workspaceExample'
import { Agenda, type AgendaSettings } from './AgendaExample'
import { meetingDayMonth, meetingRangeLabel } from './dates'
import { Icon } from './Icons'

export type TaskProps = { example: Example; onReturn: () => void }
export type ShowcaseProps = TaskProps & AgendaSettings
export type WorkspaceProps = ShowcaseProps & { open: (view: View) => void }

function Owner({ name }: { name: string }) {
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

function Digest({ example, onReturn, open }: WorkspaceProps) {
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

function Board(props: WorkspaceProps) {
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

function Protocol({ example }: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Протокол встречи</h3>
      <span>{example.step === 'draft' ? 'До публикации' : 'Опубликовано'}</span>
    </div>
    <div className="draft">
      <div><small>Поручение</small><strong>{example.task}</strong></div>
      <div><small>Исполнитель</small><Owner name={example.owner} /></div>
      <div><small>Срок</small><span>{example.day}</span></div>
      <div><small>Исходная реплика</small><p>«{example.quote}»</p></div>
    </div>
  </>
}

function Transcript({ example }: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Реплики встречи</h3><span>{meetingDayMonth}</span></div>
    <div className="dialogue">
      {['Когда выйдет анонс?', example.quote, 'И ещё один вопрос. ' + question].map((line, i) =>
        <div key={line}>
          <small>0{i + 1}</small>
          <p>{line === example.quote && <strong>Выбранная реплика</strong>}{line}</p>
        </div>)}
    </div>
  </>
}

const screens = { digest: Digest, board: Board, protocol: Protocol, source: Transcript, agenda: Agenda }

export function ShowcaseWorkspace({ view, ...props }: WorkspaceProps & { view: View }) {
  const Screen = screens[view]
  return <div className="workspace">
    <div className="sheet-bar"><ReplicaMark inverted size={24} /><b>Команда запуска</b><span>Пример</span></div>
    <div className="sheet-body">
      <div className="meeting-label">{meeting} · {meetingDayMonth}</div>
      <Screen {...props} />
    </div>
  </div>
}
