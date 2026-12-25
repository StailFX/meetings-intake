import { Button, ReplicaMark } from '@replica/ui'
import { useEffect, useRef, useState } from 'react'
import type { Identity } from '../../../apiClient'
import { useCardHeightMorph } from '../hooks/useCardHeightMorph'
import { resolveAccessCopy, resolveAuthMode } from '../model/authValidation'
import type { LoadingTone, Session } from '../model/session'
import { Center } from '../styles/center'
import { Panel } from '../styles/panel'
import { AccessHeader, AccessSoundscape } from './AccessChrome'
import { AccessStory } from './AccessStory'
import { AuthForms } from './AuthForms'
import { SessionProgress } from './SessionProgress'

export function Access({
  session, retry, invite, resetToken, onSuccess, initialRegister = false, guestEmail, navigateGuest, loadingTone,
}: {
  session: Session
  retry: () => void
  invite?: string
  resetToken?: string
  onSuccess: (account: Identity) => void
  guestEmail?: { current: string }
  initialRegister?: boolean
  navigateGuest?: (route: '/' | '/login' | '/register') => void
  loadingTone?: LoadingTone
}) {
  const [fields, setFields] = useState<Record<string, string>>({})
  const [register, setRegister] = useState(Boolean(initialRegister) && !invite && !resetToken)
  const [swapped, setSwapped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const syncedInitialRef = useRef(Boolean(initialRegister) && !invite && !resetToken)

  useEffect(() => {
    const next = Boolean(initialRegister) && !invite && !resetToken
    if (syncedInitialRef.current === next) return
    syncedInitialRef.current = next
    setRegister(next)
    setError('')
    setFields({})
    setSwapped(true)
  }, [initialRegister, invite, resetToken])

  const { heading, cardRef, captureCurrentHeight } = useCardHeightMorph(register, session)
  const mode = resolveAuthMode({ register, invite, resetToken })
  const { modeKey, title, subtitle } = resolveAccessCopy(mode)

  function handleToggleMode() {
    captureCurrentHeight()
    const next = !register
    syncedInitialRef.current = next
    setError('')
    setFields({})
    setSwapped(true)
    setRegister(next)
    if (navigateGuest) navigateGuest(next ? '/register' : '/login')
  }

  if (session === 'loading') {
    return <SessionProgress tone={loadingTone} role="status" aria-busy="true" aria-label="Проверяем вход" />
  }

  return (
    <Center lang="ru">
      <AccessSoundscape />
      <AccessHeader busy={busy} onBackHome={navigateGuest ? () => navigateGuest('/') : undefined} />
      <div className="access-stage">
        <AccessStory />
        <Panel ref={cardRef} className="access-card">
          <div className="access-card-head">
            <div className="access-card-brand"><ReplicaMark size={30} /><span>Реплика</span></div>
            {session !== 'error' && (
              <div key={modeKey} className="access-head-swap" data-swapped={swapped ? 'true' : undefined}>
                <h1 ref={heading} tabIndex={-1}>{title}</h1>
                <p className="access-subtitle">{subtitle}</p>
              </div>
            )}
          </div>
          {session === 'error' ? (
            <>
              <p className="access-alert" role="alert">Не удалось проверить сессию.</p>
              <Button className="access-submit" onClick={retry}>Повторить</Button>
            </>
          ) : (
            <AuthForms
              mode={mode} swapped={swapped}
              busy={busy} error={error} fields={fields} guestEmail={guestEmail}
              setBusy={setBusy} setError={setError} setFields={setFields}
              onSuccess={onSuccess} onToggleMode={handleToggleMode}
            />
          )}
        </Panel>
      </div>
    </Center>
  )
}
