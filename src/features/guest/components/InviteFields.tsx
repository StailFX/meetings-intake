import { TextField } from '@replica/ui'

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
