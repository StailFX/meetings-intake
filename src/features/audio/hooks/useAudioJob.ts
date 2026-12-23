import { useEffect, useState } from 'react'
import * as api from '../../../audioApi'
import { AUDIO_FILE_LIMIT, type AudioImportProps } from '../model/format'
import { useAudioActions } from './useAudioActions'
import { useAudioLeaveGuard } from './useAudioLeaveGuard'
import { useAudioOperation } from './useAudioOperation'
import { useAudioPoll } from './useAudioPoll'
import { useAudioRecorder } from './useAudioRecorder'

export function useAudioJob({
  meeting,
  resumeJobId,
  onSaved,
  onSaving,
  onActive,
  onJobChange,
  onResumeCleared,
}: Omit<AudioImportProps, 'children'>) {
  const [file, setFile] = useState<File>()
  const [job, setJob] = useState<api.Job>()
  const [progress, setProgress] = useState(0)
  const [speakers, setSpeakers] = useState<Record<string, string>>({})
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [offset, setOffset] = useState(0)
  const [saveFromTop, setSaveFromTop] = useState(false)
  const op = useAudioOperation(job, onSaving)

  const resetEdits = () => { setEdits({}); setSpeakers({}); setOffset(0) }

  function acceptJob(next: api.Job) {
    setJob(next)
    onJobChange?.()
    if (next.status === 'failed') op.failed(new Error('Не удалось распознать речь. Проверьте запись.'), 'upload')
  }

  async function upload(selected: File) {
    const signal = op.begin()
    setJob(undefined)
    setProgress(0)
    if (!selected.size || selected.size > AUDIO_FILE_LIMIT) {
      setFile(undefined)
      op.setError(selected.size ? 'Размер файла превышает 100 МБ.' : 'Запись пуста.')
      return
    }
    setFile(selected)
    try {
      const next = await api.upload(selected, signal, (percent) => {
        if (!signal.aborted && op.mountedRef.current) setProgress(percent)
      })
      if (!signal.aborted && op.mountedRef.current) acceptJob(next)
    } catch (issue) { if (!signal.aborted && op.mountedRef.current) op.failed(issue, 'upload') }
  }

  const { elapsed, setElapsed, stop, record } = useAudioRecorder({
    mountedRef: op.mountedRef, begin: op.begin, setFile, setError: op.setError, failed: op.failed,
    onComplete: (recording) => void upload(recording),
  })
  const active = !!file || !!job || elapsed !== undefined
  useEffect(() => { onActive(active) }, [active, onActive])
  const releaseRef = useAudioLeaveGuard(active)

  useEffect(() => {
    op.mountedRef.current = true
    return () => op.teardown(stop)
  }, [])

  const poll = useAudioPoll({
    op, job, resumeJobId, acceptJob,
    onResumeReset: () => { setFile(undefined); resetEdits() },
  })

  const { dialog, discard, cancel, save } = useAudioActions({
    op, meeting, file, job, elapsed, releaseRef, speakers, edits, stop,
    setElapsed, setJob, setFile, resetEdits, onSaved, onJobChange, onResumeCleared,
  })

  function repeat() {
    if (op.retry === 'record') void record()
    if (op.retry === 'upload' && file) void upload(file)
    const targetJobId = job?.jobId ?? resumeJobId
    if (op.retry === 'poll' && targetJobId) void poll(targetJobId)
    if (op.retry === 'cancel') void discard()
    if (op.retry === 'save') void save()
  }

  return {
    file, job, progress, elapsed, error: op.error, retry: op.retry, cancelling: op.cancelling, active,
    speakers, setSpeakers, edits, setEdits, offset, setOffset, saveFromTop, setSaveFromTop,
    dialog, begin: op.begin, setError: op.setError, upload, record, stop, cancel, save, repeat,
  }
}
