import { Button, TextField } from '@replica/ui'
import type { FormEvent } from 'react'
import { Panel } from '../../../GuestAccess'

export function TeamRenamePanel({
  teamNameInput,
  setTeamNameInput,
  renameErr,
  setRenameErr,
  busy,
  onSubmit,
  onCancel,
}: {
  teamNameInput: string
  setTeamNameInput: (value: string) => void
  renameErr: string
  setRenameErr: (value: string) => void
  busy: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}) {
  return (
    <Panel>
      <h2>Название команды</h2>
      <form className="tm-rename-form" noValidate onSubmit={onSubmit}>
        <TextField
          label="Новое название"
          name="teamName"
          value={teamNameInput}
          onChange={e => { setTeamNameInput(e.target.value); setRenameErr('') }}
          maxLength={150}
          required
        />
        <Button type="submit" loading={busy}>Сохранить</Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
          Отмена
        </Button>
      </form>
      {renameErr && <p role="alert">{renameErr}</p>}
    </Panel>
  )
}
