import { useEffect, useRef, useState, type FormEvent } from 'react'
import { newRequestId, type ApiServices, type SourcePayload } from '../../../apiClient'
import { matchSpeakerParticipant } from '../model/format'
import type { QuestionModalSegment, SourcesCache, TaskModalSegment } from '../model/types'

type Params = {
  source: SourcePayload
  services: ApiServices
  cache?: SourcesCache
  taskModalSeg: TaskModalSegment | null
  questionModalSeg: QuestionModalSegment | null
  onCloseTask: () => void
  onCloseQuestion: () => void
  onCreated: (notice: string) => Promise<void>
}

export function useCreateFromSegment({
  source, services, cache, taskModalSeg, questionModalSeg, onCloseTask, onCloseQuestion, onCreated,
}: Params) {
  const [taskTitle, setTaskTitle] = useState('')
  const [taskAssignee, setTaskAssignee] = useState('')
  const [taskDueDate, setTaskDueDate] = useState<string | null>(null)
  const [questionText, setQuestionText] = useState('')
  const [modalError, setModalError] = useState('')
  const [savingAction, setSavingAction] = useState(false)
  const mountedRef = useRef(true)
  const participantsRef = useRef(source.meeting.participants)
  participantsRef.current = source.meeting.participants

  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false } }, [])

  useEffect(() => {
    if (!taskModalSeg) return
    setModalError(''); setTaskTitle(''); setTaskDueDate(null)
    setTaskAssignee(matchSpeakerParticipant(taskModalSeg.speaker, participantsRef.current))
  }, [taskModalSeg])

  useEffect(() => {
    if (!questionModalSeg) return
    setModalError(''); setQuestionText('')
  }, [questionModalSeg])

  async function runSubmit(action: () => Promise<void>, onSuccess: () => void, notice: string, fallbackErr: string) {
    setSavingAction(true); setModalError('')
    try {
      await action()
      if (!mountedRef.current) return
      onSuccess()
      if (cache) cache.byMeeting?.clear()
      await onCreated(notice)
    } catch (err) {
      if (mountedRef.current) setModalError(err instanceof Error && err.message ? err.message : fallbackErr)
    } finally {
      if (mountedRef.current) setSavingAction(false)
    }
  }

  async function submitTask(event: FormEvent) {
    event.preventDefault()
    if (!taskModalSeg || savingAction || !taskTitle.trim()) return
    await runSubmit(
      () => services.createTask({
        requestId: newRequestId(), title: taskTitle.trim(), assignee: taskAssignee.trim() || null,
        dueDate: taskDueDate || null, meetingId: source.meeting.id, meetingTitle: source.meeting.title,
        segmentId: taskModalSeg.id, quote: taskModalSeg.text,
      }).then(() => undefined),
      () => { onCloseTask(); setTaskTitle(''); setTaskAssignee(''); setTaskDueDate(null); setModalError('') },
      'Поручение создано и привязано к реплике.',
      'Не удалось создать поручение.',
    )
  }

  async function submitQuestion(event: FormEvent) {
    event.preventDefault()
    if (!questionModalSeg || savingAction || !questionText.trim()) return
    await runSubmit(
      () => services.createQuestion({
        requestId: newRequestId(), meetingId: source.meeting.id, meetingTitle: source.meeting.title,
        segmentId: questionModalSeg.id, quote: questionModalSeg.text, text: questionText.trim(),
      }).then(() => undefined),
      () => { onCloseQuestion(); setQuestionText(''); setModalError('') },
      'Открытый вопрос добавлен в сводку.',
      'Не удалось добавить вопрос.',
    )
  }

  return {
    taskTitle, setTaskTitle, taskAssignee, setTaskAssignee, taskDueDate, setTaskDueDate,
    questionText, setQuestionText, modalError, setModalError, savingAction, submitTask, submitQuestion,
  }
}
