import { Button, DatePicker, Dialog, Select, TextArea, TextField } from '@replica/ui'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { newRequestId, type ApiServices, type SourcePayload } from '../apiClient'
import { matchSpeakerParticipant } from './sourceFormat'
import { DialogActions, DialogForm, DialogQuote, ModalError } from './sourcesDialogs.styles'
import type { QuestionModalSegment, SourcesCache, TaskModalSegment } from './types'

type Props = {
  source: SourcePayload
  services: ApiServices
  cache?: SourcesCache
  taskModalSeg: TaskModalSegment | null
  questionModalSeg: QuestionModalSegment | null
  onCloseTask: () => void
  onCloseQuestion: () => void
  onCreated: (notice: string) => Promise<void>
}

export function CreateFromSegmentDialogs({
  source,
  services,
  cache,
  taskModalSeg,
  questionModalSeg,
  onCloseTask,
  onCloseQuestion,
  onCreated,
}: Props) {
  const [taskTitle, setTaskTitle] = useState('')
  const [taskAssignee, setTaskAssignee] = useState('')
  const [taskDueDate, setTaskDueDate] = useState<string | null>(null)
  const [questionText, setQuestionText] = useState('')
  const [modalError, setModalError] = useState('')
  const [savingAction, setSavingAction] = useState(false)
  const mountedRef = useRef(true)
  const participantsRef = useRef(source.meeting.participants)
  participantsRef.current = source.meeting.participants

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (!taskModalSeg) return
    setModalError(''); setTaskTitle(''); setTaskDueDate(null)
    setTaskAssignee(matchSpeakerParticipant(taskModalSeg.speaker, participantsRef.current))
  }, [taskModalSeg])

  useEffect(() => {
    if (!questionModalSeg) return
    setModalError(''); setQuestionText('')
  }, [questionModalSeg])

  async function submitTask(event: FormEvent) {
    event.preventDefault()
    if (!taskModalSeg || savingAction || !taskTitle.trim()) return
    setSavingAction(true); setModalError('')
    try {
      await services.createTask({
        requestId: newRequestId(),
        title: taskTitle.trim(),
        assignee: taskAssignee.trim() || null,
        dueDate: taskDueDate || null,
        meetingId: source.meeting.id,
        meetingTitle: source.meeting.title,
        segmentId: taskModalSeg.id,
        quote: taskModalSeg.text,
      })
      if (!mountedRef.current) return
      onCloseTask()
      setTaskTitle(''); setTaskAssignee(''); setTaskDueDate(null); setModalError('')
      if (cache) cache.byMeeting?.clear()
      await onCreated('Поручение создано и привязано к реплике.')
    } catch (err) {
      if (mountedRef.current) setModalError(err instanceof Error && err.message ? err.message : 'Не удалось создать поручение.')
    } finally {
      if (mountedRef.current) setSavingAction(false)
    }
  }

  async function submitQuestion(event: FormEvent) {
    event.preventDefault()
    if (!questionModalSeg || savingAction || !questionText.trim()) return
    setSavingAction(true); setModalError('')
    try {
      await services.createQuestion({
        requestId: newRequestId(),
        meetingId: source.meeting.id,
        meetingTitle: source.meeting.title,
        segmentId: questionModalSeg.id,
        quote: questionModalSeg.text,
        text: questionText.trim(),
      })
      if (!mountedRef.current) return
      onCloseQuestion()
      setQuestionText(''); setModalError('')
      if (cache) cache.byMeeting?.clear()
      await onCreated('Открытый вопрос добавлен в сводку.')
    } catch (err) {
      if (mountedRef.current) setModalError(err instanceof Error && err.message ? err.message : 'Не удалось добавить вопрос.')
    } finally {
      if (mountedRef.current) setSavingAction(false)
    }
  }

  return (
    <>
      {taskModalSeg && (
        <Dialog open onClose={() => { if (!savingAction) { onCloseTask(); setModalError('') } }} title="Создать поручение из реплики">
          <DialogForm onSubmit={(e) => void submitTask(e)}>
            <DialogQuote>«{taskModalSeg.text}»</DialogQuote>
            <TextField label="Формулировка поручения" required disabled={savingAction} value={taskTitle}
              placeholder="Например, подготовить обновлённую смету" onValueChange={setTaskTitle} />
            {source.meeting.participants.length > 0 ? (
              <Select label="Исполнитель" disabled={savingAction} value={taskAssignee} onChange={setTaskAssignee} options={[
                { value: '', label: 'Без исполнителя' },
                ...(taskAssignee && !source.meeting.participants.includes(taskAssignee) ? [{ value: taskAssignee, label: taskAssignee }] : []),
                ...source.meeting.participants.map((p) => ({ value: p, label: p })),
              ]} />
            ) : (
              <TextField label="Исполнитель" disabled={savingAction} value={taskAssignee}
                placeholder="Имя исполнителя (необязательно)" onValueChange={setTaskAssignee} />
            )}
            <DatePicker label="Срок" disabled={savingAction} value={taskDueDate} onChange={setTaskDueDate} clearable />
            {modalError && <ModalError role="alert">{modalError}</ModalError>}
            <DialogActions>
              <Button type="button" variant="secondary" disabled={savingAction} onClick={() => { onCloseTask(); setModalError('') }}>Отмена</Button>
              <Button type="submit" variant="primary" loading={savingAction} disabled={!taskTitle.trim()}>Создать поручение</Button>
            </DialogActions>
          </DialogForm>
        </Dialog>
      )}
      {questionModalSeg && (
        <Dialog open onClose={() => { if (!savingAction) { onCloseQuestion(); setModalError('') } }} title="Добавить открытый вопрос из реплики">
          <DialogForm onSubmit={(e) => void submitQuestion(e)}>
            <DialogQuote>«{questionModalSeg.text}»</DialogQuote>
            <TextArea label="Формулировка вопроса" required disabled={savingAction} minRows={2} maxRows={5} autosize
              value={questionText} placeholder="Что нужно уточнить на следующей встрече?" onValueChange={setQuestionText} />
            {modalError && <ModalError role="alert">{modalError}</ModalError>}
            <DialogActions>
              <Button type="button" variant="secondary" disabled={savingAction} onClick={() => { onCloseQuestion(); setModalError('') }}>Отмена</Button>
              <Button type="submit" variant="primary" loading={savingAction} disabled={!questionText.trim()}>Добавить вопрос</Button>
            </DialogActions>
          </DialogForm>
        </Dialog>
      )}
    </>
  )
}
