import { Button, ButtonBase, ProgressBar, Select, TextField } from '@replica/ui'
import type { FormEvent } from 'react'
import type { SavedMeeting } from '../meetingStorage'
import { runProgressLabel, runProgressPercent, type RunProgressState } from '../meetingImportProgress'
import { participantNames } from '../participantNames'
import { routeHref, sandbox, SERVER_WORKSPACE } from '../releaseRuntime'
import { spaClick, toggleParticipantInList } from './meetingFormat'
import { ImportCard } from './meetingsPrimitives'

export function TeamParticipantChips({
  teamMembers,
  value,
  disabled,
  onChange,
}: {
  teamMembers: readonly string[]
  value: string
  disabled?: boolean
  onChange: (next: string) => void
}) {
  if (!teamMembers.length) return null
  const selected = new Set(participantNames(value).map((n) => n.toLocaleLowerCase('ru')))
  return (
    <div className="ri-member-chips" role="group" aria-label="Участники команды">
      <span className="ri-member-chips-label">Команда:</span>
      {teamMembers.map((name) => {
        const active = selected.has(name.toLocaleLowerCase('ru'))
        return (
          <ButtonBase
            key={name}
            type="button"
            className="ri-member-chip"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(toggleParticipantInList(value, name))}
          >
            {active ? `✓ ${name}` : `+ ${name}`}
          </ButtonBase>
        )
      })}
    </div>
  )
}

export function MeetingParticipantsEditor({
  meeting,
  aiParse,
  teamMode,
  teamMembers,
  mode,
  setMode,
  limit,
  busy,
  progress,
  error,
  planLimitError,
  protocol,
  participantInput,
  setParticipantInput,
  navigate,
  onClearError,
  onSend,
  onSaveParticipants,
}: {
  meeting: SavedMeeting
  aiParse: boolean
  teamMode?: boolean
  teamMembers: readonly string[]
  mode: 'live' | 'manual'
  setMode: (mode: 'live' | 'manual') => void
  limit?: string
  busy: boolean
  progress: RunProgressState | null
  error: string
  planLimitError: boolean
  protocol?: string
  participantInput: string
  setParticipantInput: (v: string) => void
  navigate?: (path: string) => void
  onClearError: () => void
  onSend: () => void
  onSaveParticipants: (e: FormEvent) => void
}) {
  return (
    <ImportCard className="ri-card" aria-label="Протокол">
      <h2>Протокол встречи</h2>
      {meeting.latestRun && protocol && (
        <p className="ri-muted">
          {meeting.latestRun.actionCount > 0 && meeting.latestRun.publishedCount >= meeting.latestRun.actionCount
            ? `Протокол опубликован: ${meeting.latestRun.publishedCount} из ${meeting.latestRun.actionCount} поручений на доске.`
            : `Сохранённый черновик протокола: опубликовано ${meeting.latestRun.publishedCount} из ${meeting.latestRun.actionCount}.`}
        </p>
      )}
      {!sandbox && limit && <p role="alert">{limit} Создайте новую редакцию с частью текста. Оригинал сохранится.</p>}
      {sandbox ? (
        <p><a href={SERVER_WORKSPACE + '/meetings'} target="_blank" rel="noreferrer">Перейти в общее пространство</a></p>
      ) : meeting.participants.length > 0 ? (
        <div className="ri-protocol-controls">
          <Select<'live' | 'manual'>
            label="Способ разбора" disabled={busy} value={mode}
            options={[...(aiParse ? [{ value: 'live' as const, label: 'Авторазбор' }] : []), { value: 'manual', label: 'По репликам' }]}
            onChange={(value) => { setMode(value); onClearError() }}
          />
          <Button type="button" className="ri-primary" disabled={busy || Boolean(limit)} onClick={onSend}>Подготовить черновик протокола</Button>
          <p className="ri-muted ri-mode-note">{mode === 'live'
            ? 'GigaChat получит расшифровку и найдёт поручения, решения и вопросы.'
            : 'По одной карточке на реплику. Исполнителей и сроки вы укажете сами.'}</p>
        </div>
      ) : (
        <form noValidate className="ri-stack" onSubmit={onSaveParticipants}>
          <p className="ri-muted">Добавьте участников, чтобы подготовить протокол.</p>
          <div>
            <TextField label="Участники для протокола" required disabled={busy} value={participantInput} onChange={(e) => setParticipantInput(e.currentTarget.value)} />
            <TeamParticipantChips teamMembers={teamMembers} value={participantInput} disabled={busy} onChange={setParticipantInput} />
          </div>
          <div className="ri-actions"><Button type="submit" disabled={busy}>Сохранить участников</Button></div>
        </form>
      )}
      {busy && mode === 'live' && (
        <div role="status" className="ri-progress">
          <ProgressBar height={14} tone="pine" label={runProgressLabel(progress?.event)} value={runProgressPercent(progress)} />
        </div>
      )}
      {busy && mode !== 'live' && <p role="status">Подготавливаем протокол…</p>}
      {error && (
        planLimitError && teamMode && navigate ? (
          <div role="alert" className="ri-plan-alert">
            <span>{error}</span>
            <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/team')}>Настроить тариф</Button>
          </div>
        ) : <p role="alert">{error}</p>
      )}
      {protocol && (
        <p className="ri-protocol-link">
          <a href={protocol.startsWith('/') ? routeHref(protocol) : protocol}
            onClick={navigate && protocol.startsWith('/') ? spaClick(protocol, navigate) : undefined}>
            Открыть протокол
          </a>
        </p>
      )}
    </ImportCard>
  )
}
