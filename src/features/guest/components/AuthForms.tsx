import { Button, ButtonBase, PasswordField, TextField } from '@replica/ui'
import type { Identity } from '../../../apiClient'
import { PasswordRules } from '../../../PasswordRules'
import { useAuthSubmit } from '../hooks/useAuthSubmit'
import { INVITE_TITLE, RESET_SUBMIT_LABEL } from '../model/authValidation'
import { InviteExtraFields } from './InviteFields'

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
  const { password, setPassword, submit } = useAuthSubmit({
    register, invite, resetToken, setBusy, setError, setFields, onSuccess,
  })
  const modeKey = resetToken ? 'reset' : invite ? 'invite' : register ? 'register' : 'login'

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
