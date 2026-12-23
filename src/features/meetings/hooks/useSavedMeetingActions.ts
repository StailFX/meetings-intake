import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { protocolLimit, sharedMeetings, type MeetingAccess } from '../../../meetingApi'
import type { SavedMeeting } from '../../../meetingStorage'
import { participantNames } from '../../../participantNames'
import { routeHref } from '../../../releaseRuntime'
import { meetingErrorMessage } from '../model/format'
import { useSavedMeetingRun } from './useSavedMeetingRun'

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
  const [error, setError] = useState(() => initialError?.text ?? '')
  const [busy, setBusy] = useState(false)
  const [editingMeta, setEditingMeta] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const mounted = useRef(false)
  const runAbort = useRef<AbortController | null>(null)

  const run = useSavedMeetingRun({
    meeting, access, aiParse, limit, busy, participantInput, initialError, mounted, runAbort,
    setBusy, setError, setMeeting, setParticipantInput, onUpdated, onRunCreated,
  })

  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; runAbort.current?.abort(); runAbort.current = null }
  }, [])

  useEffect(() => {
    setMeeting(initial)
    run.setProtocol(initial.latestRun && access === sharedMeetings ? '/protocols/' + encodeURIComponent(initial.latestRun.runId) : undefined)
  }, [initial, access])

  async function saveMetadata(event: FormEvent) {
    event.preventDefault()
    if (busy || !access.patchMetadata) return
    const nextTitle = metaTitle.trim()
    if (!nextTitle) { setError('Укажите название встречи.'); return }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(metaDate)) { setError('Укажите дату встречи.'); return }
    setBusy(true); setError('')
    try {
      const updated = await access.patchMetadata(meeting.id, {
        title: nextTitle, meetingDate: metaDate, timeZone: metaZone, participants: participantNames(participantInput),
      })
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

  return {
    meeting, setMeeting, limit, metaTitle, setMetaTitle, metaDate, setMetaDate, metaZone, setMetaZone,
    participantInput, setParticipantInput, error, setError, busy, editingMeta, setEditingMeta,
    confirmDelete, setConfirmDelete, saveMetadata, toggleArchive, removeMeeting, ...run,
  }
}
