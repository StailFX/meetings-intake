import { useRef, useState, type Dispatch, type FormEvent, type MutableRefObject, type SetStateAction } from 'react'
import { newRequestId } from '../../../apiClient'
import { protocolHref, sharedMeetings, type MeetingAccess, type RunProgressEvent } from '../../../meetingApi'
import type { RunProgressState } from '../../../meetingImportProgress'
import type { SavedMeeting } from '../../../meetingStorage'
import { participantNames } from '../../../participantNames'
import { sandbox } from '../../../releaseRuntime'
import { parseText } from '../../../transcriptImport'
import { isPlanLimitError, meetingErrorMessage } from '../model/format'

type Params = {
  meeting: SavedMeeting; access: MeetingAccess; aiParse: boolean; limit?: string; busy: boolean
  participantInput: string; initialError?: { text: string; planLimit?: boolean }
  mounted: MutableRefObject<boolean>; runAbort: MutableRefObject<AbortController | null>
  setBusy: Dispatch<SetStateAction<boolean>>; setError: Dispatch<SetStateAction<string>>
  setMeeting: Dispatch<SetStateAction<SavedMeeting>>; setParticipantInput: Dispatch<SetStateAction<string>>
  onUpdated?: (meeting: SavedMeeting) => void; onRunCreated?: () => void
}

export function useSavedMeetingRun(p: Params) {
  const [mode, setMode] = useState<'manual' | 'live'>(p.aiParse ? 'live' : 'manual')
  const [protocol, setProtocol] = useState<string | undefined>(() =>
    p.meeting.latestRun && p.access === sharedMeetings ? '/protocols/' + encodeURIComponent(p.meeting.latestRun.runId) : undefined,
  )
  const [planLimitError, setPlanLimitError] = useState(() => Boolean(p.initialError?.planLimit))
  const [progress, setProgress] = useState<RunProgressState | null>(null)
  const rosterRequest = useRef<{ input: string; id: string }>()

  async function send() {
    if (p.limit || p.busy) return
    if (sandbox) { p.setError('Автоматический разбор доступен в общем пространстве команды.'); return }
    p.runAbort.current?.abort()
    const controller = new AbortController()
    p.runAbort.current = controller
    const { signal } = controller
    p.setBusy(true); p.setError(''); setPlanLimitError(false); setProtocol(undefined); setProgress(null)
    const onProgress = mode === 'live' ? (event: RunProgressEvent) => {
      if (!p.mounted.current || signal.aborted) return
      setProgress((prev) => ({ event, completed: event.stage === 'chunk_done' ? Math.max(prev?.completed ?? 0, event.completed) : (prev?.completed ?? 0) }))
    } : undefined
    try {
      const href = await protocolHref(p.meeting, mode, p.access === sharedMeetings, import.meta.env.VITE_PROTOCOL_URL, undefined, onProgress, signal)
      if (!p.mounted.current || signal.aborted) return
      setProtocol(href); p.onRunCreated?.()
    } catch (issue) {
      if (!p.mounted.current || signal.aborted) return
      p.setError(meetingErrorMessage(issue)); setPlanLimitError(isPlanLimitError(issue))
    } finally {
      if (p.runAbort.current === controller) p.runAbort.current = null
      if (p.mounted.current && !signal.aborted) { p.setBusy(false); setProgress(null) }
    }
  }

  async function saveParticipants(event: FormEvent) {
    event.preventDefault()
    if (p.busy) return
    const participants = participantNames(p.participantInput)
    if (!participants.length) { p.setError('Укажите хотя бы одного участника.'); return }
    p.setBusy(true); p.setError(''); setProtocol(undefined); setProgress(null)
    try {
      if (p.access.patchMetadata) {
        const updated = await p.access.patchMetadata(p.meeting.id, { participants })
        if (!p.mounted.current) return
        p.setMeeting(updated); p.setParticipantInput(updated.participants.join(', ')); p.onUpdated?.(updated); return
      }
      const { title, meetingDate, timeZone, agendaId, transcript: previous, id } = p.meeting
      const transcript = previous.sourceKind === 'glossa-json' || previous.sourceKind === 'asr-json'
        ? previous
        : { ...parseText(previous.original, { participants }), sourceKind: previous.sourceKind }
      const input = { title, meetingDate, timeZone, participants, ...(agendaId ? { agendaId } : {}), transcript }
      const key = JSON.stringify([p.meeting.revision, participants])
      if (rosterRequest.current?.input !== key) rosterRequest.current = { input: key, id: newRequestId() }
      const updated = await p.access.save(input, rosterRequest.current.id, id, p.meeting.revision)
      if (!p.mounted.current) return
      p.setMeeting(updated); p.setParticipantInput(updated.participants.join(', ')); p.onUpdated?.(updated)
    } catch (issue) { if (p.mounted.current) p.setError(meetingErrorMessage(issue)) }
    finally { if (p.mounted.current) p.setBusy(false) }
  }

  return { mode, setMode, protocol, setProtocol, planLimitError, setPlanLimitError, progress, setProgress, send, saveParticipants }
}
