import { Button } from '@replica/ui'
import type { SourcePayload } from '../apiClient'
import { SourceChevron } from './GlobalSearchBar'
import { formatSourceDate } from './sourceFormat'
import type { SourceLinkBuilder } from './types'

type Props = {
  source: SourcePayload
  writable: boolean
  followupEnabled: boolean
  link: SourceLinkBuilder
  navigate: (path: string) => void
}

export function SourceAsidePanel({ source, writable, followupEnabled, link, navigate }: Props) {
  return (
    <aside className="rs-source-aside">
      <section className="rs-card">
        <h2>{source.segmentId ? 'Связано с репликой' : 'Связано со встречей'}</h2>
        {source.linkedTasks.length === 0 && source.linkedQuestions.length === 0 && (source.linkedDecisions?.length ?? 0) === 0 && (
          <p className="rs-muted">
            {source.segmentId ? 'К этой реплике пока нет поручений, решений или вопросов.' : 'У этой встречи пока нет поручений, решений или вопросов.'}
          </p>
        )}

        {source.linkedTasks.length > 0 && (
          <div className="rs-linked-group">
            <h3>Поручения</h3>
            <ul className="rs-linked-list">
              {source.linkedTasks.map((task) => (
                <li key={task.id}>
                  <a className="rs-related" {...link(`/board/tasks/${encodeURIComponent(task.id)}`)}>
                    <strong>{task.title}</strong>
                    <span className="rs-muted">
                      {task.assignee || 'Без исполнителя'} · {formatSourceDate(task.dueDate)}
                    </span>
                    <SourceChevron />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}

        {source.linkedDecisions && source.linkedDecisions.length > 0 && (
          <div className="rs-linked-group">
            <h3>Решения</h3>
            <ul className="rs-linked-list" style={{ display: 'grid', gap: 8 }}>
              {source.linkedDecisions.map((decision) => (
                <li key={decision.id} className="rs-decision-item">
                  {decision.text}
                </li>
              ))}
            </ul>
          </div>
        )}

        {source.linkedQuestions.length > 0 && (
          <div className="rs-linked-group">
            <h3>Вопросы</h3>
            <ul className="rs-linked-list">
              {source.linkedQuestions.map((q) => (
                <li key={q.id}>
                  {followupEnabled ? (
                    <a
                      className="rs-related"
                      {...link(q.status === 'open' ? `/followup?questionId=${encodeURIComponent(q.id)}` : '/followup')}
                    >
                      <strong>{q.text}</strong>
                      <span className="rs-muted">{q.status === 'open' ? 'Открыт' : 'Закрыт'}</span>
                      <SourceChevron />
                    </a>
                  ) : (
                    <div className="rs-related">
                      <strong>{q.text}</strong>
                      <span className="rs-muted">{q.status === 'open' ? 'Открыт' : 'Закрыт'}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {(source.meeting.runId || writable) && (
          <div className="rs-row-actions">
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                navigate(source.meeting.runId ? `/protocols/${encodeURIComponent(source.meeting.runId)}` : `/meetings/${encodeURIComponent(source.meeting.id)}`)
              }
            >
              {source.meeting.runId ? 'Открыть протокол →' : 'Открыть встречу →'}
            </Button>
          </div>
        )}
      </section>
    </aside>
  )
}
