import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { newRequestId } from '../apiClient'
import { protocolHref, sharedMeetings, type MeetingAccess, type RunProgressEvent } from '../meetingApi'
import type { RunProgressState } from '../meetingImportProgress'
import type { SavedMeeting } from '../meetingStorage'
import { participantNames } from '../participantNames'
import { sandbox } from '../releaseRuntime'
import { parseText, readTranscriptFile, type ParsedTranscript } from '../transcriptImport'
import { isPlanLimitError, meetingErrorMessage } from './meetingFormat'
import type { MeetingDraft, MeetingErrors, MeetingPrefill } from './types'

type Params = {
  access: MeetingAccess
  aiParse: boolean
  draft?: MeetingDraft
  prefill?: MeetingPrefill
  previous?: SavedMeeting
  title: string
  meetingDate: string
  timeZone: string
  participants: string
  text: string
  file?: File
  source: 'text' | 'file' | 'audio'
  setErrors: Dispatch<SetStateAction<MeetingErrors>>
  setPreview: Dispatch<SetStateAction<ParsedTranscript | undefined>>
  onSaved: (meeting: SavedMeeting, analyzeError?: { text: string; planLimit: boolean }) => void
  onAnalyzed?: (meeting: SavedMeeting, protocolPath: string) => void
}

export function useMeetingFormSubmit(p: Params) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [analyzingProgress, setAnalyzingProgress] = useState<RunProgressState | null>(null)
  const mounted = useRef(false)
  const runAbort = useRef<AbortController | null>(null)
  const lock = useRef(false)
  const request = useRef<{ body: string; id: string }>()

  useLayoutEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      runAbort.current?.abort()
      runAbort.current = null
    }
  }, [])

  async function prepare(save: boolean, analyzeAfter = false) {
    if (lock.current) return
    const submittedDraft = p.draft?.current
    lock.current = true; setBusy(true); setError(''); setAnalyzingProgress(null)
    try {
      const problems: MeetingErrors = {}
      if (save && !p.title.trim()) problems.title = 'Укажите название встречи.'
      if (save && !/^\d{4}-\d{2}-\d{2}$/.test(p.meetingDate)) problems.meetingDate = 'Укажите дату встречи.'
      try { new Intl.DateTimeFormat('ru', { timeZone: p.timeZone.trim() }).format() }
      catch { problems.timeZone = 'Укажите часовой пояс, например Europe/Moscow.' }
      const people = participantNames(p.participants)
      if (analyzeAfter && !people.length) {
        setError('Укажите хотя бы одного участника для разбора протокола или нажмите «Сохранить встречу».')
        return
      }
      let transcript: ParsedTranscript | undefined
      try {
        if (p.source === 'file' && !p.file) throw new Error('Выберите файл расшифровки (TXT или JSON).')
        transcript = p.source === 'file' && p.file
          ? await readTranscriptFile(p.file, { participants: people })
          : parseText(p.text, { participants: people })
      } catch (issue) { problems.transcript = meetingErrorMessage(issue) }
      if (!mounted.current) return
      p.setErrors(problems); p.setPreview(transcript)
      if (!save || !transcript || Object.keys(problems).length) return
      const agendaId = p.prefill?.agendaId ?? p.previous?.agendaId
      const input = {
        title: p.title.trim(), meetingDate: p.meetingDate, timeZone: p.timeZone.trim(),
        participants: people, ...(agendaId ? { agendaId } : {}), transcript,
      }
      const body = JSON.stringify([input.title, p.meetingDate, input.timeZone, people, agendaId ?? null, transcript.sourceKind, transcript.original])
      if (request.current?.body !== body) request.current = { body, id: newRequestId() }
      const meeting = await p.access.save(input, request.current.id, p.previous?.id, p.previous?.revision)
      if (p.draft && p.draft.current === submittedDraft) p.draft.current = undefined
      if (!mounted.current) return
      if (analyzeAfter && p.onAnalyzed && !sandbox) {
        const mode: 'live' | 'manual' = p.aiParse ? 'live' : 'manual'
        runAbort.current?.abort()
        const controller = new AbortController()
        runAbort.current = controller
        const { signal } = controller
        const onProgress = mode === 'live' ? (event: RunProgressEvent) => {
          if (!mounted.current || signal.aborted) return
          setAnalyzingProgress((prev) => ({
            event,
            completed: event.stage === 'chunk_done' ? Math.max(prev?.completed ?? 0, event.completed) : (prev?.completed ?? 0),
          }))
        } : undefined
        try {
          const href = await protocolHref(meeting, mode, p.access === sharedMeetings, import.meta.env.VITE_PROTOCOL_URL, undefined, onProgress, signal)
          if (mounted.current && !signal.aborted) p.onAnalyzed(meeting, href)
          return
        } catch (analyzeIssue) {
          // Meeting is already saved; open it if auto-analysis failed so work is never lost.
          if (mounted.current && !signal.aborted) {
            const detail = meetingErrorMessage(analyzeIssue)
            setError(detail)
            p.onSaved(meeting, { text: detail, planLimit: isPlanLimitError(analyzeIssue) })
          }
          return
        } finally { if (runAbort.current === controller) runAbort.current = null }
      }
      if (mounted.current) p.onSaved(meeting)
    } catch (issue) { if (mounted.current) setError(meetingErrorMessage(issue)) }
    finally {
      lock.current = false
      if (mounted.current) { setBusy(false); setAnalyzingProgress(null) }
    }
  }

  return { error, setError, busy, setBusy, analyzingProgress, prepare }
}
