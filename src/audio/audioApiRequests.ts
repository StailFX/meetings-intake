import {
  AUDIO_INVALID_ERROR,
  isJobSummary,
  isRecord,
  readJob,
  type ImportCommand,
  type JobSummary,
} from './audioApiTypes'
import { audioRequest } from './audioApiXhr'

export async function upload(file: File, signal: AbortSignal, progress: (percent: number) => void) {
  const data = new FormData()
  data.append('file', file)
  return readJob(await audioRequest('POST', '', signal, data, progress))
}

export async function list(signal: AbortSignal): Promise<JobSummary[]> {
  const data = await audioRequest('GET', '/jobs', signal)
  if (!isRecord(data) || !Array.isArray(data.jobs)) return []
  return data.jobs.filter(isJobSummary)
}

export async function status(id: string, signal: AbortSignal) {
  const job = readJob(await audioRequest('GET', '/' + encodeURIComponent(id), signal))
  if (job.jobId !== id) throw new Error(AUDIO_INVALID_ERROR)
  return job
}

export function cancel(id: string, signal: AbortSignal) {
  return audioRequest('DELETE', '/' + encodeURIComponent(id), signal)
}

export async function save(id: string, command: ImportCommand, signal: AbortSignal) {
  const result = await audioRequest('POST', '/' + encodeURIComponent(id) + '/import', signal, command)
  if (!result || typeof result !== 'object' || !('meetingId' in result)
    || typeof result.meetingId !== 'string' || !result.meetingId) throw new Error(AUDIO_INVALID_ERROR)
  return result.meetingId
}
