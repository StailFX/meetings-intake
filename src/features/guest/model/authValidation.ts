import { passwordError } from '../../../PasswordRules'
import { emailPattern } from './session'

export const INVITE_TITLE = 'Принять приглашение'
export const INVITE_SUBTITLE =
  'Если у вас уже есть аккаунт, введите свой email и пароль. Для нового аккаунта укажите также имя.'

export const RESET_TITLE = 'Новый пароль'
export const RESET_SUBTITLE =
  'Введите email вашего аккаунта и задайте новый пароль не короче 10 символов.'
export const RESET_SUBMIT_LABEL = 'Сохранить пароль и войти'

export function inviteAcceptEndpoint(token: string) {
  return `/invites/${encodeURIComponent(token)}/accept` as const
}

export function resetPasswordEndpoint(token: string) {
  return `/auth/reset-password/${encodeURIComponent(token)}` as const
}

export function resolveAccessCopy({
  register,
  invite,
  resetToken,
}: {
  register: boolean
  invite?: string
  resetToken?: string
}) {
  const modeKey = resetToken ? 'reset' : invite ? 'invite' : register ? 'register' : 'login'
  const title = resetToken ? RESET_TITLE : invite ? INVITE_TITLE : register ? 'Регистрация команды' : 'Вход'
  const subtitle = resetToken
    ? RESET_SUBTITLE
    : invite
      ? INVITE_SUBTITLE
      : register
        ? 'Создайте пространство для встреч и поручений. Пригласить коллег можно позже.'
        : 'Войдите в рабочее пространство вашей команды.'
  return { modeKey, title, subtitle }
}

export function validateAuthSubmission({
  register,
  resetToken,
  body,
  teamName,
  name,
  passwordValue,
}: {
  register: boolean
  resetToken?: string
  body: Record<string, string>
  teamName: string
  name: string
  passwordValue: string
}): { issues: Record<string, string>; summaryError: string } {
  const issues: Record<string, string> = {}
  if (register && !teamName) issues.teamName = 'Введите название команды.'
  if (register && !name) issues.name = 'Введите имя.'
  if (!body.email) issues.email = 'Введите email.'
  else if (!emailPattern.test(body.email)) issues.email = 'Проверьте адрес электронной почты.'
  if (!passwordValue) issues.password = 'Введите пароль.'
  else if (register || resetToken) {
    const issue = passwordError(passwordValue)
    if (issue) issues.password = issue
  }
  const summaryError = !register && !resetToken && !body.email && !passwordValue
    ? 'Введите email и пароль.'
    : ''
  return { issues, summaryError }
}
