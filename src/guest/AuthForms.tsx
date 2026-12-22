import { Button, ButtonBase, PasswordField, TextField } from '@replica/ui'
import { useEffect, useState, type FormEvent } from 'react'
import { signIn, type Identity } from '../apiClient'
import { PasswordRules } from '../PasswordRules'
import { INVITE_TITLE, InviteExtraFields, inviteAcceptEndpoint } from './InviteFlow'
import { RESET_SUBMIT_LABEL, resetPasswordEndpoint, validateAuthSubmission } from './ResetPasswordFlow'
import { message } from './useSession'

export type AuthFormsProps = {
  register: boolean
  invite?: string
  resetToken?: string
  swapped: boolean
  busy: boolean
  error: string
  fields: Record<string, string>
  guestEmail?: { current: string }
  setBusy: (busy: boolean) => void
  setError: (error: string) => void
  setFields: (next: Record<string, string> | ((prev: Record<string, string>) => Record<string, string>)) => void
  onSuccess: (account: Identity) => void
  onToggleMode: () => void
}

export function AuthForms({
  register, invite, resetToken, swapped, busy, error, fields, guestEmail,
  setBusy, setError, setFields, onSuccess, onToggleMode,
}: AuthFormsProps) {
  const [password, setPassword] = useState('')
  useEffect(() => { setPassword('') }, [register, invite, resetToken])

  const modeKey = resetToken ? 'reset' : invite ? 'invite' : register ? 'register' : 'login'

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

    const { issues, summaryError } = validateAuthSubmission({ register, resetToken, body, teamName, name, passwordValue })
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
      const endpoint = resetToken
        ? resetPasswordEndpoint(resetToken)
        : invite
          ? inviteAcceptEndpoint(invite)
          : register
            ? ('/auth/register' as const)
            : ('/auth/login' as const)
      onSuccess(await signIn(endpoint, body))
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <form
        noValidate
        onSubmit={submit}
        onInput={event => {
          const input = event.target
          if (!(input instanceof HTMLInputElement)) return
          if (input.name === 'email' && guestEmail) guestEmail.current = input.value
          if (fields[input.name]) setFields(current => ({ ...current, [input.name]: '' }))
          setError('')
        }}
      >
        {(register || invite) && !resetToken && (
          <InviteExtraFields register={register} swapped={swapped} fields={fields} />
        )}
        <TextField
          name="email"
          error={fields.email}
          defaultValue={guestEmail?.current}
          label="Email"
          placeholder="name@company.ru"
          type="email"
          required
          maxLength={254}
          autoComplete="username"
        />
        <PasswordField
          key={modeKey}
          name="password"
          error={fields.password}
          label={resetToken ? 'Новый пароль' : 'Пароль'}
          required
          maxLength={256}
          value={password}
          onChange={event => setPassword(event.target.value)}
          hint={register || resetToken || invite ? <PasswordRules value={password} invite={!!invite} /> : undefined}
          autoComplete={register || resetToken ? 'new-password' : 'current-password'}
        />
        {error && <p className="access-alert" role="alert">{error}</p>}
        <Button type="submit" className="access-submit" loading={busy}>
          {resetToken ? RESET_SUBMIT_LABEL : invite ? INVITE_TITLE : register ? 'Создать команду' : 'Войти'}
        </Button>
        {!register && !invite && !resetToken && (
          <p className="access-help-note">
            Используйте email и пароль, с которыми вы зарегистрировались или приняли приглашение.
          </p>
        )}
      </form>
      {!invite && !resetToken && (
        <div
          key={register ? 'register-foot' : 'login-foot'}
          className="access-footer"
          data-swapped={swapped ? 'true' : undefined}
        >
          <span>{register ? 'Уже есть команда?' : 'Впервые в Реплике?'}</span>
          <ButtonBase type="button" className="access-switch-btn" disabled={busy} onClick={onToggleMode}>
            {register ? 'У меня есть аккаунт' : 'Регистрация команды'}
          </ButtonBase>
        </div>
      )}
    </>
  )
}
