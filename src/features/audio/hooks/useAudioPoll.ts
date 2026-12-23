import { useEffect } from 'react'
import * as api from '../../../audioApi'
import type { AudioOperation } from './useAudioOperation'

type PollParams = {
  op: AudioOperation
  job: api.Job | undefined
  resumeJobId?: string
  acceptJob: (next: api.Job) => void
  onResumeReset: () => void
}

export function useAudioPoll({ op, job, resumeJobId, acceptJob, onResumeReset }: PollParams) {
  async function poll(id: string) {
    const gen = ++op.pollGen.current
    op.setPolling(true)
    const signal = op.begin('poll')
    try {
      const next = await api.status(id, signal)
      if (!signal.aborted && op.mountedRef.current) acceptJob(next)
    } catch (issue) {
      if (!signal.aborted && op.mountedRef.current) op.failed(issue, 'poll')
    } finally {
      if (op.mountedRef.current && op.pollGen.current === gen) op.setPolling(false)
    }
  }

  useEffect(() => {
    if (!resumeJobId || resumeJobId === op.currentJob.current?.jobId) return
    onResumeReset()
    void poll(resumeJobId)
  }, [resumeJobId])

  useEffect(() => {
    if (!job || op.error || op.polling || op.cancelling || (job.status !== 'queued' && job.status !== 'processing')) return
    const timeout = window.setTimeout(() => void poll(job.jobId), 2000)
    return () => window.clearTimeout(timeout)
  }, [job, op.error, op.polling, op.cancelling])

  return poll
}
