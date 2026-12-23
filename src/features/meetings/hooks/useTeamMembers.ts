import { useEffect, useState } from 'react'
import { apiJson } from '../../../apiClient'

export function useTeamMemberNames(enabled: boolean): string[] {
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    if (!enabled || typeof apiJson !== 'function') return
    let active = true
    void apiJson<{ members?: { name?: string }[] }>('/team/members')
      .then((data) => {
        if (!active || !Array.isArray(data?.members)) return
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
      .catch(() => {})
    return () => { active = false }
  }, [enabled])
  return names
}
