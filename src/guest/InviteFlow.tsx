import { TextField } from '@replica/ui'

export const INVITE_TITLE = 'Принять приглашение'
export const INVITE_SUBTITLE =
  'Если у вас уже есть аккаунт, введите свой email и пароль. Для нового аккаунта укажите также имя.'

export function inviteAcceptEndpoint(token: string) {
  return `/invites/${encodeURIComponent(token)}/accept` as const
}

export function InviteExtraFields({
  register,
  swapped,
  fields,
}: {
  register: boolean
  swapped: boolean
  fields: Record<string, string>
}) {
  return (
    <div className="access-extra-fields" data-swapped={swapped ? 'true' : undefined}>
      {register && (
        <TextField
          name="teamName"
          error={fields.teamName}
          label="Название команды"
          placeholder="Например, Команда продукта"
          required
          maxLength={150}
          autoComplete="organization"
        />
      )}
      <TextField
        name="name"
        error={fields.name}
        label="Имя"
        placeholder="Как к вам обращаться"
        required={register}
        maxLength={150}
        autoComplete="name"
      />
    </div>
  )
}
