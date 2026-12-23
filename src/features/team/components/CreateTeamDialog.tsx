import { Button, Dialog, TextField } from '@replica/ui'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createTeam, type Identity } from '../../../apiClient'
import { message } from '../../../GuestAccess'
import { DialogStack } from '../styles/dialogs'

export function CreateTeamDialog({
  open,
  apiBaseUrl,
  onClose,
  onAccountUpdated,
}: {
  open: boolean
  apiBaseUrl?: string
  onClose: () => void
  onAccountUpdated?: (next: Identity, toast?: string) => void
}) {
  const [newTeamName, setNewTeamName] = useState('')
  const [teamBusy, setTeamBusy] = useState(false)
  const [teamErr, setTeamErr] = useState('')
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false }
  }, [])

  useEffect(() => {
    if (open) {
      setNewTeamName('')
      setTeamErr('')
    }
  }, [open])

  async function submitNewTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = newTeamName.trim()
    if (!trimmed) {
      setTeamErr('Введите название команды.')
      return
    }
    setTeamBusy(true)
    setTeamErr('')
    try {
      const created = await createTeam(trimmed, apiBaseUrl)
      if (!alive.current) return
      onClose()
      onAccountUpdated?.(created, `Команда «${created.team.name}» создана`)
    } catch (err) {
      if (alive.current) setTeamErr(message(err))
    } finally {
      if (alive.current) setTeamBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => { if (!teamBusy) onClose() }}
      title="Создать новую команду"
      description="Вы станете владельцем нового пространства. Текущие команды сохранятся в переключателе."
      width={460}
    >
      <DialogStack>
        <form className="tm-dialog-form" noValidate onSubmit={submitNewTeam}>
          <TextField
            label="Название команды"
            name="teamName"
            placeholder="Например, Команда запуска"
            value={newTeamName}
            onChange={e => { setNewTeamName(e.target.value); setTeamErr('') }}
            maxLength={150}
            required
          />
          {teamErr && <p className="tm-dialog-err" role="alert">{teamErr}</p>}
          <div className="tm-dialog-row">
            <Button type="button" variant="secondary" disabled={teamBusy} onClick={onClose}>Отмена</Button>
            <Button type="submit" loading={teamBusy}>Создать команду</Button>
          </div>
        </form>
      </DialogStack>
    </Dialog>
  )
}
