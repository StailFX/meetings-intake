import { ActionPill, SearchField } from '@replica/ui'
import type { ReactNode } from 'react'
import type { ApiServices } from '../../../apiClient'
import { useGlobalSearch } from '../hooks/useGlobalSearch'
import { formatSourceDate } from '../model/format'
import type { SourceLinkBuilder } from '../model/types'
import { SourceChevron } from './SourceChevron'

type Props = {
  services: ApiServices
  hasMeetings: boolean
  link: SourceLinkBuilder
  children: ReactNode
}

export function GlobalSearchBar({ services, hasMeetings, link, children }: Props) {
  const { query, setQuery, hits, error, searching } = useGlobalSearch(services)

  return (
    <>
      {hasMeetings && (
        <div className="rs-search-bar">
          <SearchField
            label="Поиск по всем расшифровкам"
            hideLabel
            placeholder="Поиск фразы или спикера по всем расшифровкам…"
            value={query}
            onValueChange={setQuery}
          />
        </div>
      )}

      {query.trim() ? (
        searching ? (
          <div className="rs-card" role="status">Ищем по расшифровкам…</div>
        ) : error ? (
          <div className="rs-card rs-error" role="alert">
            <p>{error}</p>
          </div>
        ) : hits && hits.length > 0 ? (
          <ul className="rs-search-results" aria-label="Результаты поиска по расшифровкам">
            {hits.map((hit) => (
              <li key={`${hit.meetingId}:${hit.segmentId}`} className="rs-search-hit">
                <div className="rs-search-hit-head">
                  <strong>{hit.meetingTitle}</strong>
                  <span className="rs-muted rs-num">{formatSourceDate(hit.meetingDate)}</span>
                </div>
                <p className="rs-segment-text" style={{ margin: 0 }}>
                  {hit.speaker && <strong>{hit.speaker}: </strong>}
                  {hit.text}
                </p>
                <div>
                  <ActionPill
                    {...link(`/sources/${encodeURIComponent(hit.meetingId)}/segments/${encodeURIComponent(hit.segmentId)}`)}
                    trailing={<SourceChevron />}
                  >
                    К реплике
                  </ActionPill>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rs-card rs-empty-box">
            <p className="rs-muted">По запросу «{query.trim()}» реплик не найдено.</p>
          </div>
        )
      ) : children}
    </>
  )
}
