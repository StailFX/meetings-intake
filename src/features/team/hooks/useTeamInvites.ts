import { useCallback, useEffect, useState, type FormEvent, type MutableRefObject } from 'react'
import { apiJson, type CreatedInvite, type Role, type TeamInvite } from '../../../apiClient'
import { emailPattern } from '../../../GuestAccess'
import { buildPublicLink } from '../model/links'
import { HEX_TOKEN_RE, type InvitesResponse, type TeamCache } from '../model/types'

export function useTeamInvites({
  isOwner,
  apiBaseUrl,
  cache,
  alive,
  run,
  setError,
}: {
  isOwner: boolean
  apiBaseUrl?: string
  cache?: TeamCache
  alive: MutableRefObject<boolean>
  run: (action: () => Promise<void>) => Promise<void>
  setError: (msg: string) => void
}) {
  const [invites, setInvites] = useState<TeamInvite[] | null>(() => cache?.invites ?? null)
  const [sessionInviteUrls, setSessionInviteUrls] = useState<Record<string, string>>({})
  const [role, setRole] = useState<Role>('member')
  const [url, setUrl] = useState('')
  const [copied, setCopied] = useState('')

  const loadInvites = useCallback(() => {
    if (!isOwner) return
    void apiJson<InvitesResponse>('/team/invites', undefined, apiBaseUrl ? { apiBaseUrl } : undefined)
      .then(data => {
        if (!alive.current || !Array.isArray(data?.invites)) return
        if (cache) cache.invites = data.invites
        setInvites(data.invites)
      })
      .catch(() => { /* older mock backends may not implement GET /team/invites */ })
  }, [alive, apiBaseUrl, cache, isOwner])

  useEffect(() => { loadInvites() }, [loadInvites])

  function applyCreatedInvite(created: CreatedInvite) {
    if (typeof created.token !== 'string' || !HEX_TOKEN_RE.test(created.token)) {
      throw new Error('Сервер вернул некорректный токен приглашения.')
    }
    if (!alive.current) return false
    const href = buildPublicLink('invite', created.token)
    setUrl(href)
    if (created.id) setSessionInviteUrls(prev => ({ ...prev, [created.id as string]: href }))
    return true
  }

  function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    if (email && !emailPattern.test(email)) return setError('Проверьте адрес электронной почты.')
    setCopied(''); setUrl('')
    void run(async () => {
      const created = await apiJson<CreatedInvite>(
        '/team/invites', email ? { email, role } : { role }, apiBaseUrl ? { apiBaseUrl } : undefined,
      )
      if (applyCreatedInvite(created)) loadInvites()
    })
  }

  function revokeInvite(inviteId: string) {
    void run(async () => {
      const result = await apiJson<InvitesResponse>(
        `/team/invites/${encodeURIComponent(inviteId)}`, undefined, { ...(apiBaseUrl ? { apiBaseUrl } : {}), method: 'DELETE' },
      )
      if (!alive.current) return
      if (cache) cache.invites = result.invites
      setInvites(result.invites)
    })
  }

  function reissueInvite(inviteId: string) {
    setCopied('')
    void run(async () => {
      const result = await apiJson<CreatedInvite>(
        `/team/invites/${encodeURIComponent(inviteId)}/reissue`, {}, apiBaseUrl ? { apiBaseUrl } : undefined,
      )
      if (!applyCreatedInvite(result)) return
      if (Array.isArray(result.invites)) {
        if (cache) cache.invites = result.invites
        setInvites(result.invites)
      } else loadInvites()
    })
  }

  return {
    invites, sessionInviteUrls, role, setRole, url, copied, setCopied, submitInvite, revokeInvite, reissueInvite,
  }
}
