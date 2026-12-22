import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as api from '../audioApi'
import {
  AUDIO_FILE_LIMIT,
  useAudioLeaveGuard,
  type AudioImportProps,
  type AudioRetryAction,
} from './audioFormat'
import { useAudioActions } from './useAudioActions'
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
  const [error, setError] = useState('')
  const [retry, setRetry] = useState<AudioRetryAction>()
  const [polling, setPolling] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [speakers, setSpeakers] = useState<Record<string, string>>({})
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [offset, setOffset] = useState(0)
  const [saveFromTop, setSaveFromTop] = useState(false)

  const operation = useRef<AbortController>()
  const mountedRef = useRef(true)
  const pollGen = useRef(0)
  const cancelGen = useRef(0)
  const saveGen = useRef(0)
  const savingRef = useRef(false)
  const onSavingRef = useRef(onSaving)
  useLayoutEffect(() => { onSavingRef.current = onSaving }, [onSaving])
  // Upload can finish while the dialog is open. Cancel the latest server job.
  const currentJob = useRef(job)
  useLayoutEffect(() => { currentJob.current = job }, [job])

  function begin(kind?: 'poll' | 'cancel' | 'save') {
    operation.current?.abort()
    operation.current = new AbortController()
    if (kind !== 'poll') { pollGen.current++; setPolling(false) }
    if (kind !== 'cancel') { cancelGen.current++; setCancelling(false) }
    if (kind !== 'save' && savingRef.current) {
      saveGen.current++
      savingRef.current = false
      onSavingRef.current(false)
    }
    setError('')
    setRetry(undefined)
    return operation.current.signal
  }

  function failed(issue: unknown, action: AudioRetryAction) {
    setError(issue instanceof Error ? issue.message : 'Не удалось обработать запись.')
    setRetry(action)
  }

  function acceptJob(next: api.Job) {
    setJob(next)
    onJobChange?.()
    if (next.status === 'failed') failed(new Error('Не удалось распознать речь. Проверьте запись.'), 'upload')
  }

  async function upload(selected: File) {
    const signal = begin()
    setJob(undefined)
    setProgress(0)
    if (!selected.size || selected.size > AUDIO_FILE_LIMIT) {
      setFile(undefined)
      setError(selected.size ? 'Размер файла превышает 100 МБ.' : 'Запись пуста.')
      return
    }
    setFile(selected)
    try {
      const next = await api.upload(selected, signal, (percent) => {
        if (!signal.aborted && mountedRef.current) setProgress(percent)
      })
      if (!signal.aborted && mountedRef.current) acceptJob(next)
    } catch (issue) { if (!signal.aborted && mountedRef.current) failed(issue, 'upload') }
  }

  const { elapsed, setElapsed, stop, record } = useAudioRecorder({
    mountedRef, begin, setFile, setError, failed, onComplete: (recording) => void upload(recording),
  })
  const active = !!file || !!job || elapsed !== undefined
  useEffect(() => { onActive(active) }, [active, onActive])
  const releaseRef = useAudioLeaveGuard(active)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false; operation.current?.abort(); stop(); pollGen.current++; cancelGen.current++
      if (savingRef.current) { saveGen.current++; savingRef.current = false; onSavingRef.current(false) }
    }
  }, [])

  async function poll(id: string) {
    const gen = ++pollGen.current; setPolling(true)
    const signal = begin('poll')
    try {
      const next = await api.status(id, signal)
      if (!signal.aborted && mountedRef.current) acceptJob(next)
    } catch (issue) { if (!signal.aborted && mountedRef.current) failed(issue, 'poll') }
    finally { if (mountedRef.current && pollGen.current === gen) setPolling(false) }
  }

  useEffect(() => {
    if (!resumeJobId || resumeJobId === currentJob.current?.jobId) return
    setFile(undefined); setEdits({}); setSpeakers({}); setOffset(0)
    void poll(resumeJobId)
  }, [resumeJobId])

  useEffect(() => {
    if (!job || error || polling || cancelling || (job.status !== 'queued' && job.status !== 'processing')) return
    const timeout = window.setTimeout(() => void poll(job.jobId), 2000)
    return () => window.clearTimeout(timeout)
  }, [job, error, polling, cancelling])

  const { dialog, discard, cancel, save } = useAudioActions({
    meeting, file, job, elapsed, currentJob, mountedRef, cancelGen, saveGen,
    savingRef, onSavingRef, releaseRef, speakers, edits, begin, stop, failed,
    setError, setElapsed, setCancelling, setJob, setFile, setEdits, setSpeakers,
    setOffset, onSaved, onJobChange, onResumeCleared,
  })

  function repeat() {
    if (retry === 'record') void record()
    if (retry === 'upload' && file) void upload(file)
    const targetJobId = job?.jobId ?? resumeJobId
    if (retry === 'poll' && targetJobId) void poll(targetJobId)
    if (retry === 'cancel') void discard()
    if (retry === 'save') void save()
  }

  return {
    file, job, progress, elapsed, error, retry, cancelling, active,
    speakers, setSpeakers, edits, setEdits, offset, setOffset,
    saveFromTop, setSaveFromTop, dialog, begin, setError,
    upload, record, stop, cancel, save, repeat,
  }
}
