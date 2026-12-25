import { useEffect, useState } from 'react'
import { apiJson } from '../../../apiClient'

export function useTeamMemberNames(enabled: boolean): string[] {
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    if (!enabled || typeof apiJson !== 'function') return
    const controller = new AbortController()
    void apiJson<{ members?: { name?: string }[] }>('/team/members', undefined, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted || !Array.isArray(data?.members)) return
        const seen = new Set<string>()
        const next: string[] = []
        for (const m of data.members) {
          const trimmed = typeof m?.name === 'string' ? m.name.trim() : ''
          if (!trimmed) continue
          const key = trimmed.toLocaleLowerCase('ru')
          if (seen.has(key)) continue
          seen.add(key)
          next.push(trimmed)
        }
        setNames(next)
      })
      .catch(() => { /* autocomplete list is optional; participants can still be entered manually */ })
    return () => { controller.abort() }
  }, [enabled])
  return names
}
