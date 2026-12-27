import { Button } from '@replica/ui'
import type { SourcePayload } from '../../../apiClient'
import { downloadTranscript } from '../model/exportTranscript'
import { pluralizeRu } from '../model/format'

type Props = { source: SourcePayload; visibleCount: number }

export function TranscriptHeader({ source, visibleCount }: Props) {
  return (
    <div className="rs-box-head">
      <h2>Транскрипт</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <span className="rs-count rs-num">{pluralizeRu(visibleCount, 'реплика', 'реплики', 'реплик')}</span>
        {source.segments.length > 0 && (
          <Button type="button" variant="secondary" size="sm" onClick={() => downloadTranscript(source)}>
            Скачать расшифровку
          </Button>
        )}
      </div>
    </div>
  )
}
