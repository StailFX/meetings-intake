import { useCallback, useEffect, useState, type MutableRefObject } from 'react'
import { apiJson, notifyEntity, type PasswordResetLink, type Role } from '../../../apiClient'
import { message } from '../../../GuestAccess'
import { buildPublicLink } from '../model/links'
import { HEX_TOKEN_RE, type Member, type MembersResponse, type ResetDialogInfo, type TeamCache } from '../model/types'

export function useTeamMembers({
  apiBaseUrl,
  cache,
  alive,
  run,
}: {
  apiBaseUrl?: string
  cache?: TeamCache
  alive: MutableRefObject<boolean>
  run: (action: () => Promise<void>) => Promise<void>
}) {
  const [members, setMembers] = useState<Member[] | null>(() => cache?.members ?? null)
  const [loadError, setLoadError] = useState('')
  const [resetDialog, setResetDialog] = useState<ResetDialogInfo | null>(null)
  const [resetCopied, setResetCopied] = useState('')

  const load = useCallback((usePrewarmed = false) => {
    setLoadError('')
    if (usePrewarmed && cache?.members && !cache.pending && cache.loadedAt && Date.now() - cache.loadedAt < 2000) return
    const promise = usePrewarmed && cache?.pending
      ? cache.pending
      : apiJson<MembersResponse>('/team/members', undefined, apiBaseUrl ? { apiBaseUrl } : undefined).then(data => {
          if (cache) { cache.members = data.members; cache.loadedAt = Date.now() }
          return data.members
        })
    void promise
      .then(list => { if (alive.current) { setMembers(list); setLoadError('') } })
      .catch(err => { if (alive.current) setLoadError(message(err)) })
  }, [alive, apiBaseUrl, cache])

  useEffect(() => { load(true) }, [load])

  function updateMember(member: Member, next?: Role, reassignUserId?: string) {
    void run(async () => {
      const query = !next && reassignUserId ? `?reassignToUserId=${encodeURIComponent(reassignUserId)}` : ''
      const result = await apiJson<MembersResponse>(
        `/team/members/${encodeURIComponent(member.id)}${query}`,
        next ? { role: next } : undefined,
        { ...(apiBaseUrl ? { apiBaseUrl } : {}), method: next ? 'PATCH' : 'DELETE' },
      )
      if (!alive.current) return
      if (cache) { cache.members = result.members; cache.loadedAt = Date.now() }
      setMembers(result.members)
      if (!next && (result.reassignedTasks ?? 0) > 0) notifyEntity('task')
    })
  }

  function issuePasswordReset(member: Member) {
    setResetCopied('')
    void run(async () => {
      const data = await apiJson<PasswordResetLink>(
        `/team/members/${encodeURIComponent(member.id)}/password-reset`,
        {},
        apiBaseUrl ? { apiBaseUrl } : undefined,
      )
      if (typeof data?.token !== 'string' || !HEX_TOKEN_RE.test(data.token)) {
        throw new Error('Сервер вернул некорректный токен сброса пароля.')
      }
      if (!alive.current) return
      setResetDialog({
        userName: data.userName || member.name,
        email: data.email || member.email,
        url: buildPublicLink('reset-password', data.token),
        expiresAt: data.expiresAt,
      })
    })
  }

  return { members, loadError, resetDialog, setResetDialog, resetCopied, setResetCopied, load, updateMember, issuePasswordReset }
}
