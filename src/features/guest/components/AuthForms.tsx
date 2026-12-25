import { Button, ButtonBase, PasswordField, TextField } from '@replica/ui'
import type { Identity } from '../../../apiClient'
import { PasswordRules } from '../../../PasswordRules'
import { useAuthSubmit } from '../hooks/useAuthSubmit'
import { resolveAccessCopy, type AuthMode } from '../model/authValidation'
import { InviteExtraFields } from './InviteFields'

export type AuthFormsProps = {
  mode: AuthMode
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
  mode, swapped, busy, error, fields, guestEmail,
  setBusy, setError, setFields, onSuccess, onToggleMode,
}: AuthFormsProps) {
  const { password, setPassword, submit } = useAuthSubmit({
    mode, setBusy, setError, setFields, onSuccess,
  })
  const { modeKey, submitLabel } = resolveAccessCopy(mode)
  const isRegister = mode.kind === 'register'
  const isLogin = mode.kind === 'login'
  const isInvite = mode.kind === 'invite'
  const isReset = mode.kind === 'reset'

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
        {(isRegister || isInvite) && (
          <InviteExtraFields register={isRegister} swapped={swapped} fields={fields} />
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
          label={isReset ? 'Новый пароль' : 'Пароль'}
          required
          maxLength={256}
          value={password}
          onChange={event => setPassword(event.target.value)}
          hint={!isLogin ? <PasswordRules value={password} invite={isInvite} /> : undefined}
          autoComplete={isRegister || isReset ? 'new-password' : 'current-password'}
        />
        {error && <p className="access-alert" role="alert">{error}</p>}
        <Button type="submit" className="access-submit" loading={busy}>
          {submitLabel}
        </Button>
        {isLogin && (
          <p className="access-help-note">
            Используйте email и пароль, с которыми вы зарегистрировались или приняли приглашение.
          </p>
        )}
      </form>
      {(isLogin || isRegister) && (
        <div
          key={isRegister ? 'register-foot' : 'login-foot'}
          className="access-footer"
          data-swapped={swapped ? 'true' : undefined}
        >
          <span>{isRegister ? 'Уже есть команда?' : 'Впервые в Реплике?'}</span>
          <ButtonBase type="button" className="access-switch-btn" disabled={busy} onClick={onToggleMode}>
            {isRegister ? 'У меня есть аккаунт' : 'Регистрация команды'}
          </ButtonBase>
        </div>
      )}
    </>
  )
}
