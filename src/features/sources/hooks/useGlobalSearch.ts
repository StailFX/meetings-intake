import { useEffect, useState } from 'react'
import type { ApiServices, SourceSearchResult } from '../../../apiClient'

export function useGlobalSearch(services: ApiServices) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<SourceSearchResult[] | null>(null)
  const [error, setError] = useState('')
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setHits(null)
      setError('')
      setSearching(false)
      return
    }
    let cancelled = false
    setError('')
    setSearching(true)
    const timer = window.setTimeout(() => {
      void services
        .searchSources(trimmed)
        .then((rows) => {
          if (!cancelled) {
            setError('')
            setHits(rows)
            setSearching(false)
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            setHits(null)
            setError(err instanceof Error && err.message ? err.message : 'Не удалось выполнить поиск по расшифровкам.')
            setSearching(false)
          }
        })
    }, 240)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [query, services])

  return { query, setQuery, hits, error, searching }
}
