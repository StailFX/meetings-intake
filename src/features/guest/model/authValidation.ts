import { passwordError } from '../../../PasswordRules'
import { emailPattern } from './session'

export type AuthMode =
  | { kind: 'login' }
  | { kind: 'register' }
  | { kind: 'invite'; token: string }
  | { kind: 'reset'; token: string }

export const INVITE_TITLE = 'Принять приглашение'
export const INVITE_SUBTITLE =
  'Если у вас уже есть аккаунт, введите свой email и пароль. Для нового аккаунта укажите также имя.'

export const RESET_TITLE = 'Новый пароль'
export const RESET_SUBTITLE =
  'Введите email вашего аккаунта и задайте новый пароль не короче 10 символов.'
export const RESET_SUBMIT_LABEL = 'Сохранить пароль и войти'

export function resolveAuthMode({
  register,
  invite,
  resetToken,
}: {
  register: boolean
  invite?: string
  resetToken?: string
}): AuthMode {
  if (resetToken) return { kind: 'reset', token: resetToken }
  if (invite) return { kind: 'invite', token: invite }
  return register ? { kind: 'register' } : { kind: 'login' }
}

export function authEndpointForMode(mode: AuthMode) {
  switch (mode.kind) {
    case 'reset': return `/auth/reset-password/${encodeURIComponent(mode.token)}` as const
    case 'invite': return `/invites/${encodeURIComponent(mode.token)}/accept` as const
    case 'register': return '/auth/register' as const
    case 'login': return '/auth/login' as const
  }
}

export function resolveAccessCopy(mode: AuthMode) {
  switch (mode.kind) {
    case 'reset':
      return { modeKey: mode.kind, title: RESET_TITLE, subtitle: RESET_SUBTITLE, submitLabel: RESET_SUBMIT_LABEL }
    case 'invite':
      return { modeKey: mode.kind, title: INVITE_TITLE, subtitle: INVITE_SUBTITLE, submitLabel: INVITE_TITLE }
    case 'register':
      return {
        modeKey: mode.kind,
        title: 'Регистрация команды',
        subtitle: 'Создайте пространство для встреч и поручений. Пригласить коллег можно позже.',
        submitLabel: 'Создать команду',
      }
    case 'login':
      return {
        modeKey: mode.kind,
        title: 'Вход',
        subtitle: 'Войдите в рабочее пространство вашей команды.',
        submitLabel: 'Войти',
      }
  }
}

export function validateAuthSubmission({
  mode,
  body,
  teamName,
  name,
  passwordValue,
}: {
  mode: AuthMode
  body: Record<string, string>
  teamName: string
  name: string
  passwordValue: string
}): { issues: Record<string, string>; summaryError: string } {
  const issues: Record<string, string> = {}
  const isRegister = mode.kind === 'register'
  const requiresStrongPassword = isRegister || mode.kind === 'reset'
  if (isRegister && !teamName) issues.teamName = 'Введите название команды.'
  if (isRegister && !name) issues.name = 'Введите имя.'
  if (!body.email) issues.email = 'Введите email.'
  else if (!emailPattern.test(body.email)) issues.email = 'Проверьте адрес электронной почты.'
  if (!passwordValue) issues.password = 'Введите пароль.'
  else if (requiresStrongPassword) {
    const issue = passwordError(passwordValue)
    if (issue) issues.password = issue
  }
  const summaryError = !requiresStrongPassword && !body.email && !passwordValue
    ? 'Введите email и пароль.'
    : ''
  return { issues, summaryError }
}
