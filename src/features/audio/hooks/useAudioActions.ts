import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import * as api from '../../../audioApi'
import { useConfirmAction } from '../../../ConfirmAction'
import { buildAudioSaveCommand } from '../model/format'
import type { AudioOperation } from './useAudioOperation'

type ActionsInput = {
  op: AudioOperation
  meeting: api.MeetingFields
  file: File | undefined
  job: api.Job | undefined
  elapsed: number | undefined
  releaseRef: MutableRefObject<(() => void) | undefined>
  speakers: Record<string, string>
  edits: Record<string, string>
  stop: () => void
  setElapsed: Dispatch<SetStateAction<number | undefined>>
  setJob: Dispatch<SetStateAction<api.Job | undefined>>
  setFile: Dispatch<SetStateAction<File | undefined>>
  resetEdits: () => void
  onSaved: (id: string) => void
  onJobChange?: () => void
  onResumeCleared?: () => void
}

export function useAudioActions(input: ActionsInput) {
  const { op } = input
  const { request, dialog } = useConfirmAction()

  async function discard() {
    const targetJob = op.currentJob.current
    const gen = ++op.cancelGen.current
    const signal = op.begin('cancel')
    input.stop()
    input.setElapsed(undefined)
    op.setCancelling(true)
    try {
      if (targetJob) await api.cancel(targetJob.jobId, signal)
      if (signal.aborted || !op.mountedRef.current) return
      input.setJob(undefined)
      input.setFile(undefined)
      input.resetEdits()
      input.onResumeCleared?.()
      input.onJobChange?.()
    } catch (issue) {
      if (!signal.aborted && op.mountedRef.current) op.failed(issue, 'cancel')
    } finally {
      if (op.mountedRef.current && op.cancelGen.current === gen) op.setCancelling(false)
    }
  }

  function cancel() {
    if (input.elapsed === -1) return void discard()
    request(input.file || input.job || input.elapsed === undefined ? {
      title: 'Отменить импорт?',
      description: 'Несохранённая аудиозапись и правки будут потеряны.',
      label: 'Отменить импорт',
      onConfirm: discard,
    } : {
      title: 'Прервать запись?',
      description: 'Записанное аудио будет удалено без сохранения.',
      label: 'Удалить запись',
      onConfirm: discard,
    })
  }

  async function save() {
    if (op.savingRef.current || input.job?.status !== 'done') return
    const signal = op.begin('save')
    const built = buildAudioSaveCommand(input.meeting, input.job.result.segments, input.speakers, input.edits)
    if ('error' in built) return op.setError(built.error)
    const gen = ++op.saveGen.current
    op.savingRef.current = true
    op.onSavingRef.current(true)
    try {
      const id = await api.save(input.job.jobId, built.command, signal)
      if (!signal.aborted && op.mountedRef.current) {
        input.releaseRef.current?.()
        input.onResumeCleared?.()
        input.onJobChange?.()
        input.onSaved(id)
      }
    } catch (issue) {
      if (!signal.aborted && op.mountedRef.current) op.failed(issue, 'save')
    } finally {
      if (op.saveGen.current === gen) {
        op.savingRef.current = false
        op.onSavingRef.current(false)
      }
    }
  }

  return { dialog, discard, cancel, save }
}
