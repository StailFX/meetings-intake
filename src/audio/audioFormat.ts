import { createContext, type MutableRefObject, type ReactNode, useContext, useLayoutEffect, useRef } from 'react'
import type { Job, MeetingFields, Segment } from '../audioApi'

export const AudioGuard = createContext<MutableRefObject<boolean> | null>(null)
export const AUDIO_FILE_LIMIT = 100 * 1024 * 1024

export type AudioRetryAction = 'record' | 'upload' | 'poll' | 'save' | 'cancel'

export type AudioImportProps = {
  children?: ReactNode
  meeting: MeetingFields
  resumeJobId?: string
  onSaved: (id: string) => void
  onActive: (active: boolean) => void
  onSaving: (busy: boolean) => void
  onJobChange?: () => void
  onResumeCleared?: () => void
}

export function timecode(ms: number) {
  const safeMs = Number.isFinite(ms) ? Math.floor(Math.max(0, ms)) : 0
  const seconds = Math.floor(safeMs / 1000)
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .slice(seconds >= 3600 ? 0 : 1).map((n) => String(n).padStart(2, '0')).join(':')
}

export function matchParticipant(name: string | undefined, participants: readonly string[]): string | undefined {
  const key = name?.trim().toLocaleLowerCase('ru')
  if (!key) return undefined
  return participants.find((participant) => participant.trim().toLocaleLowerCase('ru') === key)
}

export function downloadRecording(recording: File) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(recording)
  link.download = recording.name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export function describeAudioStage(cancelling: boolean, elapsed: number | undefined, job: Job | undefined, progress: number) {
  const stage = cancelling ? 'Отменяем обработку…'
    : elapsed === -1 ? 'Запрашиваем доступ к микрофону…'
    : job?.status === 'queued' ? 'В очереди'
    : job?.status === 'processing' ? 'Распознавание речи'
    : progress === 100 ? 'Ожидаем подтверждения загрузки…' : 'Загрузка аудио'
  const percent = cancelling || elapsed === -1 ? undefined
    : job?.status === 'processing' ? job.progress
    : !job && progress > 0 && progress < 100 ? progress : undefined
  return { stage, percent }
}

export function buildAudioSaveCommand(
  meeting: MeetingFields,
  segments: Segment[],
  speakers: Record<string, string>,
  edits: Record<string, string>,
): { error: string } | { command: MeetingFields & { speakerMap: Record<string, string>; textMap: Record<string, string> } } {
  if (!meeting.title) return { error: 'Укажите название встречи.' }
  if (!meeting.meetingDate) return { error: 'Укажите дату встречи.' }
  try { new Intl.DateTimeFormat('ru', { timeZone: meeting.timeZone }) }
  catch { return { error: 'Укажите часовой пояс, например Europe/Moscow.' } }
  const changes = segments.filter((s) => Object.hasOwn(edits, s.id) && edits[s.id].trim() !== s.text.trim())
  if (changes.some((s) => !edits[s.id].trim())) return { error: 'Заполните пустые реплики.' }
  const speakerMap = Object.fromEntries(
    Object.entries(speakers).flatMap(([id, name]) => {
      const canonical = matchParticipant(name, meeting.participants)
      return canonical ? [[id, canonical]] : []
    }),
  )
  const textMap = Object.fromEntries(changes.map((s) => [s.id, edits[s.id].trim()]))
  return { command: { ...meeting, speakerMap, textMap } }
}

export function useAudioLeaveGuard(active: boolean) {
  const guard = useContext(AudioGuard)
  const release = useRef<() => void>()
  useLayoutEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    if (guard) guard.current = true
    window.addEventListener('beforeunload', warn)
    release.current = () => {
      window.removeEventListener('beforeunload', warn)
      if (guard) guard.current = false
      release.current = undefined
    }
    return release.current
  }, [active, guard])
  return release
}
