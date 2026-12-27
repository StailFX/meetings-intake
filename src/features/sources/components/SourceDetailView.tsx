import { Button, ButtonBase, SearchField, Select } from '@replica/ui'
import { useMemo, useState, type RefObject } from 'react'
import type { ApiServices, SourcePayload } from '../../../apiClient'
import type { QuoteRange } from '../../../sourceEvidence'
import { deriveSegmentLinks, filterVisibleSegments } from '../model/cache'
import { pluralizeRu, type readReturnRoute } from '../model/format'
import type { QuestionModalSegment, SourceLinkBuilder, SourcesCache, TaskModalSegment } from '../model/types'
import { downloadTranscript } from '../model/exportTranscript'
import { SourcesSurface } from '../styles/segments'
import { CreateFromSegmentDialogs } from './CreateFromSegmentDialogs'
import { SegmentRow } from './SegmentRow'
import { SourceAsidePanel } from './SourceAsidePanel'
import { SourceDetailHeader } from './SourceDetailHeader'

type Props = {
  listPath: '/meetings' | '/sources'
  writable: boolean
  canCreate: boolean
  followupEnabled: boolean
  segmentId?: string
  returnTo: ReturnType<typeof readReturnRoute>
  source: SourcePayload | null
  evidence: { error?: string; range?: QuoteRange }
  error: string
  notice: string
  activeRef: RefObject<HTMLElement>
  services: ApiServices
  cache?: SourcesCache
  navigate: (path: string) => void
  link: SourceLinkBuilder
  onRetry: () => void
  onCopyLink: (segId: string) => void
  onCreated: (notice: string) => Promise<void>
}

export function SourceDetailView(props: Props) {
  const { listPath, writable, canCreate, followupEnabled, segmentId, returnTo, source, evidence, error, notice } = props
  const { activeRef, services, cache, navigate, link, onRetry, onCopyLink, onCreated } = props
  const [localQuery, setLocalQuery] = useState('')
  const [speakerFilter, setSpeakerFilter] = useState('')
  const [onlyLinked, setOnlyLinked] = useState(false)
  const [taskModalSeg, setTaskModalSeg] = useState<TaskModalSegment | null>(null)
  const [questionModalSeg, setQuestionModalSeg] = useState<QuestionModalSegment | null>(null)

  const segmentLinksMap = useMemo(() => deriveSegmentLinks(source), [source])
  const speakerOptions = useMemo(() => {
    if (!source) return []
    return [...new Set(source.segments.map((s) => s.speaker?.trim()).filter((v): v is string => Boolean(v)))]
  }, [source])
  const visibleSegments = useMemo(
    () => filterVisibleSegments(source, segmentLinksMap, localQuery, speakerFilter, onlyLinked),
    [localQuery, onlyLinked, segmentLinksMap, source, speakerFilter],
  )

  return (
    <SourcesSurface className="rs-sources" aria-label="Исходные реплики встречи">
      <SourceDetailHeader listPath={listPath} returnTo={returnTo} source={source} evidenceError={evidence.error}
        error={error} notice={notice} navigate={navigate} link={link} onRetry={onRetry} />
      {source && (
        <>
          <div className="rs-source-layout">
            <section className="rs-card" aria-label="Транскрипт встречи">
              <div className="rs-box-head">
                <h2>Транскрипт</h2>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="rs-count rs-num">
                    {pluralizeRu(visibleSegments.length, 'реплика', 'реплики', 'реплик')}
                  </span>

                  {source.segments.length > 0 && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => downloadTranscript(source)}
                    >
                      Скачать расшифровку
                    </Button>
                  )}
                </div>
              </div>
              {source.segments.length > 0 && (
                <div className="rs-search-bar" style={{ marginTop: 10 }}>
                  <SearchField label="Поиск в этой расшифровке" hideLabel placeholder="Поиск по тексту реплик…"
                    value={localQuery} onValueChange={setLocalQuery} />
                  {speakerOptions.length > 0 && (
                    <Select aria-label="Спикер" size="sm" value={speakerFilter} onChange={setSpeakerFilter}
                      options={[{ value: '', label: 'Все спикеры' }, ...speakerOptions.map((name) => ({ value: name, label: name }))]} />
                  )}
                  <ButtonBase type="button" className="rs-filter-pill" aria-pressed={onlyLinked} onClick={() => setOnlyLinked((v) => !v)}>
                    Только со связями
                  </ButtonBase>
                </div>
              )}
              {visibleSegments.length === 0 && <p className="rs-muted">По выбранному фильтру реплик не найдено.</p>}
              <ol className="rs-segments" data-long={!segmentId && source.segments.length > 100 ? '' : undefined}>
                {visibleSegments.map(({ seg, idx }) => (
                  <SegmentRow key={seg.id} source={source} seg={seg} idx={idx} isSelected={seg.id === source.segmentId}
                    activeRef={activeRef} evidenceRange={evidence.range} counts={segmentLinksMap[seg.id]}
                    canCreate={canCreate} link={link} onOpenTask={setTaskModalSeg} onOpenQuestion={setQuestionModalSeg}
                    onCopyLink={(id) => void onCopyLink(id)} />
                ))}
              </ol>
            </section>
            <SourceAsidePanel source={source} writable={writable} followupEnabled={followupEnabled} link={link} navigate={navigate} />
          </div>
          <CreateFromSegmentDialogs source={source} services={services} cache={cache}
            taskModalSeg={taskModalSeg} questionModalSeg={questionModalSeg}
            onCloseTask={() => setTaskModalSeg(null)} onCloseQuestion={() => setQuestionModalSeg(null)} onCreated={onCreated} />
        </>
      )}
    </SourcesSurface>
  )
}
