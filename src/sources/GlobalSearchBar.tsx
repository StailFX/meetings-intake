import { ActionPill, SearchField } from '@replica/ui'
import { useEffect, useState, type ReactNode } from 'react'
import type { ApiServices, SourceSearchResult } from '../apiClient'
import { formatSourceDate } from './sourceFormat'
import type { SourceLinkBuilder } from './types'

export function SourceChevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type Props = {
  services: ApiServices
  hasMeetings: boolean
  link: SourceLinkBuilder
  children: ReactNode
}

export function GlobalSearchBar({ services, hasMeetings, link, children }: Props) {
  const [globalQuery, setGlobalQuery] = useState('')
  const [globalHits, setGlobalHits] = useState<SourceSearchResult[] | null>(null)
  const [globalSearchError, setGlobalSearchError] = useState('')
  const [searchingGlobal, setSearchingGlobal] = useState(false)

  useEffect(() => {
    const trimmed = globalQuery.trim()
    if (!trimmed) {
      setGlobalHits(null)
      setGlobalSearchError('')
      setSearchingGlobal(false)
      return
    }
    let cancelled = false
    setGlobalSearchError('')
    setSearchingGlobal(true)
    const timer = window.setTimeout(() => {
      void services
        .searchSources(trimmed)
        .then((hits) => {
          if (!cancelled) {
            setGlobalSearchError('')
            setGlobalHits(hits)
            setSearchingGlobal(false)
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setGlobalHits(null)
            setGlobalSearchError(
              err instanceof Error && err.message ? err.message : 'Не удалось выполнить поиск по расшифровкам.',
            )
            setSearchingGlobal(false)
          }
        })
    }, 240)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [globalQuery, services])

  return (
    <>
      {hasMeetings && (
        <div className="rs-search-bar">
          <SearchField
            label="Поиск по всем расшифровкам"
            hideLabel
            placeholder="Поиск фразы или спикера по всем расшифровкам…"
            value={globalQuery}
            onValueChange={setGlobalQuery}
          />
        </div>
      )}

      {globalQuery.trim() ? (
        searchingGlobal ? (
          <div className="rs-card" role="status">Ищем по расшифровкам…</div>
        ) : globalSearchError ? (
          <div className="rs-card rs-error" role="alert">
            <p>{globalSearchError}</p>
          </div>
        ) : globalHits && globalHits.length > 0 ? (
          <ul className="rs-search-results" aria-label="Результаты поиска по расшифровкам">
            {globalHits.map((hit) => (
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
            <p className="rs-muted">По запросу «{globalQuery.trim()}» реплик не найдено.</p>
          </div>
        )
      ) : children}
    </>
  )
}
