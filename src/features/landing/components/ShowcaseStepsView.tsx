import { ReplicaMark } from '@replica/ui'
import { meetingDayMonth } from '../model/dates'
import { meeting, question, type View } from '../model/workspaceExample'
import { Agenda } from './AgendaExample'
import { Board, Digest, Owner, type ShowcaseProps, type TaskProps, type WorkspaceProps } from './ShowcaseScreens'

export type { ShowcaseProps, TaskProps, WorkspaceProps }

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
