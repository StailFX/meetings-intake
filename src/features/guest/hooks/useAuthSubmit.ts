import { useEffect, useState, type FormEvent } from 'react'
import { signIn, type Identity } from '../../../apiClient'
import {
  authEndpointForMode,
  validateAuthSubmission,
  type AuthMode,
} from '../model/authValidation'
import { message } from '../model/session'

export function useAuthSubmit({
  mode,
  setBusy,
  setError,
  setFields,
  onSuccess,
}: {
  mode: AuthMode
  setBusy: (busy: boolean) => void
  setError: (error: string) => void
  setFields: (next: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => void
  onSuccess: (account: Identity) => void
}) {
  const [password, setPassword] = useState('')
  const modeToken = mode.kind === 'invite' || mode.kind === 'reset' ? mode.token : ''
  useEffect(() => { setPassword('') }, [mode.kind, modeToken])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const body: Record<string, string> = {}
    formData.forEach((value, key) => { body[key] = typeof value === 'string' ? value : '' })
    body.email = String(formData.get('email') ?? '').trim()
    const teamName = String(formData.get('teamName') ?? '').trim()
    const name = String(formData.get('name') ?? '').trim()
    const passwordValue = String(formData.get('password') ?? '')
    body.password = passwordValue

    const { issues, summaryError } = validateAuthSubmission({ mode, body, teamName, name, passwordValue })
    setFields(issues)
    setError('')
    const first = Object.keys(issues)[0]
    if (first) {
      if (summaryError) setError(summaryError)
      event.currentTarget.querySelector<HTMLInputElement>(`input[name="${first}"]`)?.focus()
      return
    }
    if (!name) delete body.name
    setBusy(true)
    setError('')
    try {
      onSuccess(await signIn(authEndpointForMode(mode), body))
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  return { password, setPassword, submit }
}
