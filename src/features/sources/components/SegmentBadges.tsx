import { pluralizeRu } from '../model/format'

type Props = {
  counts?: { tasks: number; questions: number; decisions: number }
}

export function SegmentBadges({ counts }: Props) {
  if (!counts || counts.tasks + counts.questions + counts.decisions === 0) return null
  return (
    <div className="rs-seg-badges">
      {counts.tasks > 0 && (
        <span className="rs-seg-badge" data-kind="task">
          {pluralizeRu(counts.tasks, 'поручение', 'поручения', 'поручений')}
        </span>
      )}
      {counts.questions > 0 && (
        <span className="rs-seg-badge" data-kind="question">
          {pluralizeRu(counts.questions, 'вопрос', 'вопроса', 'вопросов')}
        </span>
      )}
      {counts.decisions > 0 && (
        <span className="rs-seg-badge" data-kind="decision">
          {pluralizeRu(counts.decisions, 'решение', 'решения', 'решений')}
        </span>
      )}
    </div>
  )
}
