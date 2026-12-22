import { ActionPill, Button } from '@replica/ui'
import type { RefObject } from 'react'
import type { SourcePayload } from '../apiClient'
import { formatTime, uniqueQuoteRange, type QuoteRange } from '../sourceEvidence'
import { SourceChevron } from './GlobalSearchBar'
import { pluralizeRu } from './sourceFormat'
import { SourceSegmentArticle } from './sourcesSegments.styles'
import type { QuestionModalSegment, SourceLinkBuilder, TaskModalSegment } from './types'

function renderHighlighted(text: string, range?: QuoteRange) {
  if (!range) return text
  const [start, end] = range
  return <>{text.slice(0, start)}<mark className="rs-mark">{text.slice(start, end)}</mark>{text.slice(end)}</>
}

type Props = {
  source: SourcePayload
  seg: SourcePayload['segments'][number]
  idx: number
  isSelected: boolean
  activeRef: RefObject<HTMLElement>
  evidenceRange?: QuoteRange
  counts?: { tasks: number; questions: number; decisions: number }
  canCreate: boolean
  link: SourceLinkBuilder
  onOpenTask: (seg: TaskModalSegment) => void
  onOpenQuestion: (seg: QuestionModalSegment) => void
  onCopyLink: (segId: string) => void
}

export function SegmentRow({
  source,
  seg,
  idx,
  isSelected,
  activeRef,
  evidenceRange,
  counts,
  canCreate,
  link,
  onOpenTask,
  onOpenQuestion,
  onCopyLink,
}: Props) {
  const linkedRange = isSelected && !evidenceRange
    ? [...source.linkedTasks, ...source.linkedQuestions]
      .filter((item) => item.source?.segmentId === seg.id && item.meetingId === source.meeting.id)
      .map((item) => uniqueQuoteRange(seg.text, item.quote)).find(Boolean)
    : undefined

  return (
    <li>
      <SourceSegmentArticle
        ref={isSelected ? activeRef : undefined}
        $active={isSelected}
        data-segment-id={seg.id}
        className={`rs-segment${isSelected ? ' rs-segment-active' : ''}`}
      >
        <div className="rs-segment-head">
          <span className="rs-stamp rs-num">#{String(idx + 1).padStart(2, '0')}</span>
          <strong>{seg.speaker || 'Говорящий неизвестен'}</strong>
          {seg.startMs != null && seg.endMs != null && (
            <span className="rs-time rs-num">{formatTime(seg.startMs)}–{formatTime(seg.endMs)}</span>
          )}
          {isSelected ? (
            <span className="rs-pill rs-pill-lime">Выбранная реплика</span>
          ) : (
            <ActionPill
              className="rs-seg-focus"
              aria-label={`Открыть реплику ${idx + 1}`}
              {...link(`/sources/${encodeURIComponent(source.meeting.id)}/segments/${encodeURIComponent(seg.id)}`)}
              trailing={<SourceChevron />}
            >
              Открыть реплику
            </ActionPill>
          )}
        </div>
        <p className="rs-segment-text">{renderHighlighted(seg.text, isSelected ? evidenceRange ?? linkedRange : undefined)}</p>
        {counts && counts.tasks + counts.questions + counts.decisions > 0 && (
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
        )}
        <div className="rs-seg-tools">
          {canCreate && (
            <>
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenTask({ id: seg.id, text: seg.text, speaker: seg.speaker })}>
                + Поручение
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenQuestion({ id: seg.id, text: seg.text })}>
                + Вопрос
              </Button>
            </>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={() => onCopyLink(seg.id)}>
            Скопировать ссылку
          </Button>
        </div>
      </SourceSegmentArticle>
    </li>
  )
}
