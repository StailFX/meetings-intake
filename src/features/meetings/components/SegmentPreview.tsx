import { ActionPill, Button } from '@replica/ui'
import { useState } from 'react'
import type { ParsedTranscript } from '../../../transcriptImport'
import { segmentTime } from '../model/format'
import { segmentHref, spaClick } from '../model/navigation'

export function SegmentPreview({
  transcript,
  meetingId,
  navigate,
}: {
  transcript: ParsedTranscript
  meetingId?: string
  navigate?: (path: string) => void
}) {
  const [offset, setOffset] = useState(0)
  const count = transcript.segments.length
  return <>
    <p className="ri-muted">Реплики {offset + 1}–{Math.min(count, offset + 50)} из {count}.</p>
    <ol className="ri-segments" start={offset + 1}>{transcript.segments.slice(offset, offset + 50).map((segment) => {
      const segPath = meetingId ? `/sources/${encodeURIComponent(meetingId)}/segments/${encodeURIComponent(segment.id)}` : ''
      return (
        <li key={segment.id}>
          {segment.startMs !== null && <small>{segmentTime(transcript, segment)}</small>}
          <p>{transcript.sourceKind === 'asr-json' && segment.speakerId && <strong>{segment.speakerId}: </strong>}{segment.rawText}</p>
          {meetingId && (
            <ActionPill
              className="ri-segment-link"
              href={segmentHref(meetingId, segment.id)}
              onClick={spaClick(segPath, navigate)}
              leading={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 5h7v7c0 3-2 5-6 7M3 5v7h7M14 5h7v7c0 3-2 5-6 7M14 5v7h7" />
                </svg>
              }
            >
              Открыть реплику {segment.ordinal + 1}
            </ActionPill>
          )}
        </li>
      )
    })}</ol>
    {meetingId && count > 50 && <nav className="ri-actions" aria-label="Страницы расшифровки">
      <Button variant="secondary" type="button" disabled={offset === 0} onClick={() => setOffset(offset - 50)}>Предыдущие 50</Button>
      <Button variant="secondary" type="button" disabled={offset + 50 >= count} onClick={() => setOffset(offset + 50)}>Следующие 50</Button>
    </nav>}
  </>
}
