import type { Dispatch, MutableRefObject, SetStateAction } from 'react'
import { useConfirmAction } from '../ConfirmAction'
import * as api from '../audioApi'
import { buildAudioSaveCommand, type AudioRetryAction } from './audioFormat'

type ActionsInput = {
  meeting: api.MeetingFields
  file: File | undefined
  job: api.Job | undefined
  elapsed: number | undefined
  currentJob: MutableRefObject<api.Job | undefined>
  mountedRef: MutableRefObject<boolean>
  cancelGen: MutableRefObject<number>
  saveGen: MutableRefObject<number>
  savingRef: MutableRefObject<boolean>
  onSavingRef: MutableRefObject<(busy: boolean) => void>
  releaseRef: MutableRefObject<(() => void) | undefined>
  speakers: Record<string, string>
  edits: Record<string, string>
  begin: (kind?: 'poll' | 'cancel' | 'save') => AbortSignal
  stop: () => void
  failed: (issue: unknown, action: AudioRetryAction) => void
  setError: Dispatch<SetStateAction<string>>
  setElapsed: Dispatch<SetStateAction<number | undefined>>
  setCancelling: Dispatch<SetStateAction<boolean>>
  setJob: Dispatch<SetStateAction<api.Job | undefined>>
  setFile: Dispatch<SetStateAction<File | undefined>>
  setEdits: Dispatch<SetStateAction<Record<string, string>>>
  setSpeakers: Dispatch<SetStateAction<Record<string, string>>>
  setOffset: Dispatch<SetStateAction<number>>
  onSaved: (id: string) => void
  onJobChange?: () => void
  onResumeCleared?: () => void
}

export function useAudioActions(input: ActionsInput) {
  const { request, dialog } = useConfirmAction()

  async function discard() {
    const targetJob = input.currentJob.current
    const gen = ++input.cancelGen.current
    const signal = input.begin('cancel')
    input.stop()
    input.setElapsed(undefined)
    input.setCancelling(true)
    try {
      if (targetJob) await api.cancel(targetJob.jobId, signal)
      if (signal.aborted || !input.mountedRef.current) return
      input.setJob(undefined)
      input.setFile(undefined)
      input.setEdits({})
      input.setSpeakers({})
      input.setOffset(0)
      input.onResumeCleared?.()
      input.onJobChange?.()
    } catch (issue) {
      if (!signal.aborted && input.mountedRef.current) input.failed(issue, 'cancel')
    } finally {
      if (input.mountedRef.current && input.cancelGen.current === gen) input.setCancelling(false)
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
    if (input.savingRef.current || input.job?.status !== 'done') return
    const signal = input.begin('save')
    const built = buildAudioSaveCommand(input.meeting, input.job.result.segments, input.speakers, input.edits)
    if ('error' in built) return input.setError(built.error)
    const gen = ++input.saveGen.current
    input.savingRef.current = true
    input.onSavingRef.current(true)
    try {
      const id = await api.save(input.job.jobId, built.command, signal)
      if (!signal.aborted && input.mountedRef.current) {
        input.releaseRef.current?.()
        input.onResumeCleared?.()
        input.onJobChange?.()
        input.onSaved(id)
      }
    } catch (issue) {
      if (!signal.aborted && input.mountedRef.current) input.failed(issue, 'save')
    } finally {
      if (input.saveGen.current === gen) {
        input.savingRef.current = false
        input.onSavingRef.current(false)
      }
    }
  }

  return { dialog, discard, cancel, save }
}
