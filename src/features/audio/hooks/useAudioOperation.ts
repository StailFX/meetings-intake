import { useLayoutEffect, useRef, useState } from 'react'
import type * as api from '../../../audioApi'
import type { AudioRetryAction } from '../model/format'

export function useAudioOperation(job: api.Job | undefined, onSaving: (busy: boolean) => void) {
  const [error, setError] = useState('')
  const [retry, setRetry] = useState<AudioRetryAction>()
  const [polling, setPolling] = useState(false)
  const [cancelling, setCancelling] = useState(false)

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

  function teardown(stopRecorder: () => void) {
    mountedRef.current = false
    operation.current?.abort()
    stopRecorder()
    pollGen.current++
    cancelGen.current++
    if (savingRef.current) {
      saveGen.current++
      savingRef.current = false
      onSavingRef.current(false)
    }
  }

  return {
    error, setError, retry, polling, setPolling, cancelling, setCancelling,
    mountedRef, pollGen, cancelGen, saveGen, savingRef, onSavingRef, currentJob,
    begin, failed, teardown,
  }
}

export type AudioOperation = ReturnType<typeof useAudioOperation>
