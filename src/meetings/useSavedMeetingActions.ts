import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { newRequestId } from '../apiClient'
import { protocolHref, protocolLimit, sharedMeetings, type MeetingAccess, type RunProgressEvent } from '../meetingApi'
import type { RunProgressState } from '../meetingImportProgress'
import type { SavedMeeting } from '../meetingStorage'
import { participantNames } from '../participantNames'
import { routeHref, sandbox } from '../releaseRuntime'
import { parseText } from '../transcriptImport'
import { isPlanLimitError, meetingErrorMessage } from './meetingFormat'

type Params = {
  initial: SavedMeeting
  access: MeetingAccess
  aiParse: boolean
  initialError?: { text: string; planLimit?: boolean }
  navigate?: (path: string) => void
  onUpdated?: (meeting: SavedMeeting) => void
  onDeleted?: (meetingId: string) => void
  onRunCreated?: () => void
}

export function useSavedMeetingActions({
  initial, access, aiParse, initialError, navigate, onUpdated, onDeleted, onRunCreated,
}: Params) {
  const [meeting, setMeeting] = useState(initial)
  const limit = useMemo(() => protocolLimit(meeting.transcript.segments), [meeting.transcript])
  const [metaTitle, setMetaTitle] = useState(initial.title)
  const [metaDate, setMetaDate] = useState(initial.meetingDate)
  const [metaZone, setMetaZone] = useState(initial.timeZone)
  const [participantInput, setParticipantInput] = useState(initial.participants.join(', '))
  const [mode, setMode] = useState<'manual' | 'live'>(aiParse ? 'live' : 'manual')
  const [protocol, setProtocol] = useState<string | undefined>(() =>
    initial.latestRun && access === sharedMeetings ? '/protocols/' + encodeURIComponent(initial.latestRun.runId) : undefined,
  )
  const [error, setError] = useState(() => initialError?.text ?? '')
  const [planLimitError, setPlanLimitError] = useState(() => Boolean(initialError?.planLimit))
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<RunProgressState | null>(null)
  const [editingMeta, setEditingMeta] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const rosterRequest = useRef<{ input: string; id: string }>()
  const mounted = useRef(false)
  const runAbort = useRef<AbortController | null>(null)

  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; runAbort.current?.abort(); runAbort.current = null }
  }, [])

  useEffect(() => {
    setMeeting(initial)
    setProtocol(initial.latestRun && access === sharedMeetings ? '/protocols/' + encodeURIComponent(initial.latestRun.runId) : undefined)
  }, [initial, access])

  async function saveMetadata(event: FormEvent) {
    event.preventDefault()
    if (busy || !access.patchMetadata) return
    const nextTitle = metaTitle.trim()
    if (!nextTitle) { setError('Укажите название встречи.'); return }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(metaDate)) { setError('Укажите дату встречи.'); return }
    setBusy(true); setError('')
    try {
      const updated = await access.patchMetadata(meeting.id, { title: nextTitle, meetingDate: metaDate, timeZone: metaZone, participants: participantNames(participantInput) })
      if (!mounted.current) return
      setMeeting(updated); setParticipantInput(updated.participants.join(', ')); setEditingMeta(false); onUpdated?.(updated)
    } catch (issue) { if (mounted.current) setError(meetingErrorMessage(issue)) }
    finally { if (mounted.current) setBusy(false) }
  }

  async function toggleArchive() {
    if (busy || !access.patchMetadata) return
    setBusy(true); setError('')
    try {
      const updated = await access.patchMetadata(meeting.id, { archived: !meeting.archived })
      if (!mounted.current) return
      setMeeting(updated); onUpdated?.(updated)
    } catch (issue) { if (mounted.current) setError(meetingErrorMessage(issue)) }
    finally { if (mounted.current) setBusy(false) }
  }

  async function removeMeeting() {
    if (busy || !access.remove) return
    setBusy(true); setError('')
    try {
      await access.remove(meeting.id)
      if (!mounted.current) return
      setConfirmDelete(false); onDeleted?.(meeting.id)
      if (navigate) navigate('/meetings')
      else location.assign(routeHref('/meetings'))
    } catch (issue) { if (mounted.current) { setConfirmDelete(false); setError(meetingErrorMessage(issue)) } }
    finally { if (mounted.current) setBusy(false) }
  }

  async function send() {
    if (limit || busy) return
    if (sandbox) { setError('Автоматический разбор доступен в общем пространстве команды.'); return }
    runAbort.current?.abort()
    const controller = new AbortController()
    runAbort.current = controller
    const { signal } = controller
    setBusy(true); setError(''); setPlanLimitError(false); setProtocol(undefined); setProgress(null)
    const onProgress = mode === 'live' ? (event: RunProgressEvent) => {
      if (!mounted.current || signal.aborted) return
      setProgress((prev) => ({ event, completed: event.stage === 'chunk_done' ? Math.max(prev?.completed ?? 0, event.completed) : (prev?.completed ?? 0) }))
    } : undefined
    try {
      const href = await protocolHref(meeting, mode, access === sharedMeetings, import.meta.env.VITE_PROTOCOL_URL, undefined, onProgress, signal)
      if (!mounted.current || signal.aborted) return
      setProtocol(href); onRunCreated?.()
    } catch (issue) {
      if (!mounted.current || signal.aborted) return
      setError(meetingErrorMessage(issue)); setPlanLimitError(isPlanLimitError(issue))
    } finally {
      if (runAbort.current === controller) runAbort.current = null
      if (mounted.current && !signal.aborted) { setBusy(false); setProgress(null) }
    }
  }

  async function saveParticipants(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const participants = participantNames(participantInput)
    if (!participants.length) { setError('Укажите хотя бы одного участника.'); return }
    setBusy(true); setError(''); setProtocol(undefined); setProgress(null)
    try {
      if (access.patchMetadata) {
        const updated = await access.patchMetadata(meeting.id, { participants })
        if (!mounted.current) return
        setMeeting(updated); setParticipantInput(updated.participants.join(', ')); onUpdated?.(updated); return
      }
      const { title, meetingDate, timeZone, agendaId, transcript: previous, id } = meeting
      const transcript = previous.sourceKind === 'glossa-json' || previous.sourceKind === 'asr-json' ? previous : { ...parseText(previous.original, { participants }), sourceKind: previous.sourceKind }
      const input = { title, meetingDate, timeZone, participants, ...(agendaId ? { agendaId } : {}), transcript }
      const key = JSON.stringify([meeting.revision, participants])
      if (rosterRequest.current?.input !== key) rosterRequest.current = { input: key, id: newRequestId() }
      const updated = await access.save(input, rosterRequest.current.id, id, meeting.revision)
      if (!mounted.current) return
      setMeeting(updated); setParticipantInput(updated.participants.join(', ')); onUpdated?.(updated)
    } catch (issue) { if (mounted.current) setError(meetingErrorMessage(issue)) }
    finally { if (mounted.current) setBusy(false) }
  }

  return {
    meeting, setMeeting, limit, metaTitle, setMetaTitle, metaDate, setMetaDate, metaZone, setMetaZone,
    participantInput, setParticipantInput, mode, setMode, protocol, setProtocol,
    error, setError, planLimitError, setPlanLimitError, busy, progress, setProgress,
    editingMeta, setEditingMeta, confirmDelete, setConfirmDelete,
    saveMetadata, toggleArchive, removeMeeting, send, saveParticipants,
  }
}
