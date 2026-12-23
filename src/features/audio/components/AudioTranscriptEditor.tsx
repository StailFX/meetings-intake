import type { Dispatch, RefObject, SetStateAction } from 'react'
import { Button, Select, TextArea } from '@replica/ui'
import type { Segment } from '../../../audioApi'
import { matchParticipant, timecode } from '../model/format'

type Props = {
  segments: Segment[]
  participants: string[]
  offset: number
  setOffset: Dispatch<SetStateAction<number>>
  speakers: Record<string, string>
  setSpeakers: Dispatch<SetStateAction<Record<string, string>>>
  edits: Record<string, string>
  setEdits: Dispatch<SetStateAction<Record<string, string>>>
  firstLineRef: RefObject<HTMLTextAreaElement>
}

export function AudioTranscriptEditor({
  segments,
  participants,
  offset,
  setOffset,
  speakers,
  setSpeakers,
  edits,
  setEdits,
  firstLineRef,
}: Props) {
  const options = [{ value: '', label: 'Не назначен' }, ...participants.map((value) => ({ value, label: value }))]
  return (
    <>
      {!participants.length && <p className="ri-muted">Добавьте участников выше, чтобы назначить говорящих.</p>}
      <ol className="ri-segments" start={offset + 1}>
        {segments.slice(offset, offset + 25).map(({ id, text, startMs, endMs }, i) => <li key={id}>
          <div className="ri-line-heading">
            <strong>Реплика {offset + i + 1}</strong>
            <small>{timecode(startMs)}–{timecode(endMs)}</small>
          </div>
          <Select label={<><span>Говорящий</span><span className="ri-sr-only"> {offset + i + 1}</span></>} options={options}
            value={matchParticipant(speakers[id], participants) ?? ''}
            onChange={(name) => setSpeakers((prev) => ({ ...prev, [id]: name }))} />
          <TextArea ref={i === 0 ? firstLineRef : undefined} minRows={2} hideLabel maxLength={20000} label={'Текст реплики ' + (offset + i + 1)}
            value={Object.hasOwn(edits, id) ? edits[id] : text}
            onChange={(e) => {
              const value = e.currentTarget.value
              setEdits((current) => ({ ...current, [id]: value }))
            }} />
        </li>)}
      </ol>
      {segments.length > 25 && <nav className="ri-actions" aria-label="Страницы реплик">
        <Button variant="secondary" type="button" disabled={!offset} onClick={() => setOffset(offset - 25)}>Предыдущие 25</Button>
        <Button variant="secondary" type="button" disabled={offset + 25 >= segments.length} onClick={() => setOffset(offset + 25)}>Следующие 25</Button>
      </nav>}
    </>
  )
}
