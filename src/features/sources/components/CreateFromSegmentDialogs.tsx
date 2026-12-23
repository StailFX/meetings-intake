import { Button, DatePicker, Dialog, Select, TextArea, TextField } from '@replica/ui'
import type { ApiServices, SourcePayload } from '../../../apiClient'
import { useCreateFromSegment } from '../hooks/useCreateFromSegment'
import type { QuestionModalSegment, SourcesCache, TaskModalSegment } from '../model/types'
import { DialogActions, DialogForm, DialogQuote, ModalError } from '../styles/dialogs'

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

export function CreateFromSegmentDialogs(props: Props) {
  const { source, taskModalSeg, questionModalSeg, onCloseTask, onCloseQuestion } = props
  const s = useCreateFromSegment(props)
  const closeTask = () => { onCloseTask(); s.setModalError('') }
  const closeQuestion = () => { onCloseQuestion(); s.setModalError('') }

  return (
    <>
      {taskModalSeg && (
        <Dialog open onClose={() => { if (!s.savingAction) closeTask() }} title="Создать поручение из реплики">
          <DialogForm onSubmit={(e) => void s.submitTask(e)}>
            <DialogQuote>«{taskModalSeg.text}»</DialogQuote>
            <TextField label="Формулировка поручения" required disabled={s.savingAction} value={s.taskTitle}
              placeholder="Например, подготовить обновлённую смету" onValueChange={s.setTaskTitle} />
            {source.meeting.participants.length > 0 ? (
              <Select label="Исполнитель" disabled={s.savingAction} value={s.taskAssignee} onChange={s.setTaskAssignee} options={[
                { value: '', label: 'Без исполнителя' },
                ...(s.taskAssignee && !source.meeting.participants.includes(s.taskAssignee) ? [{ value: s.taskAssignee, label: s.taskAssignee }] : []),
                ...source.meeting.participants.map((p) => ({ value: p, label: p })),
              ]} />
            ) : (
              <TextField label="Исполнитель" disabled={s.savingAction} value={s.taskAssignee}
                placeholder="Имя исполнителя (необязательно)" onValueChange={s.setTaskAssignee} />
            )}
            <DatePicker label="Срок" disabled={s.savingAction} value={s.taskDueDate} onChange={s.setTaskDueDate} clearable />
            {s.modalError && <ModalError role="alert">{s.modalError}</ModalError>}
            <DialogActions>
              <Button type="button" variant="secondary" disabled={s.savingAction} onClick={closeTask}>Отмена</Button>
              <Button type="submit" variant="primary" loading={s.savingAction} disabled={!s.taskTitle.trim()}>Создать поручение</Button>
            </DialogActions>
          </DialogForm>
        </Dialog>
      )}
      {questionModalSeg && (
        <Dialog open onClose={() => { if (!s.savingAction) closeQuestion() }} title="Добавить открытый вопрос из реплики">
          <DialogForm onSubmit={(e) => void s.submitQuestion(e)}>
            <DialogQuote>«{questionModalSeg.text}»</DialogQuote>
            <TextArea label="Формулировка вопроса" required disabled={s.savingAction} minRows={2} maxRows={5} autosize
              value={s.questionText} placeholder="Что нужно уточнить на следующей встрече?" onValueChange={s.setQuestionText} />
            {s.modalError && <ModalError role="alert">{s.modalError}</ModalError>}
            <DialogActions>
              <Button type="button" variant="secondary" disabled={s.savingAction} onClick={closeQuestion}>Отмена</Button>
              <Button type="submit" variant="primary" loading={s.savingAction} disabled={!s.questionText.trim()}>Добавить вопрос</Button>
            </DialogActions>
          </DialogForm>
        </Dialog>
      )}
    </>
  )
}
