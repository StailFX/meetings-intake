import { passwordError } from '../PasswordRules'
import { emailPattern } from './useSession'

export const RESET_TITLE = 'Новый пароль'
export const RESET_SUBTITLE =
  'Введите email вашего аккаунта и задайте новый пароль не короче 10 символов.'
export const RESET_SUBMIT_LABEL = 'Сохранить пароль и войти'

export function resetPasswordEndpoint(token: string) {
  return `/auth/reset-password/${encodeURIComponent(token)}` as const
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
