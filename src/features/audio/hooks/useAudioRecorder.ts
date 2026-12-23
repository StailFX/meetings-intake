import { type MutableRefObject, useRef, useState } from 'react'
import { AUDIO_FILE_LIMIT, type AudioRetryAction } from '../model/format'

type RecorderOptions = {
  mountedRef: MutableRefObject<boolean>
  begin: () => AbortSignal
  setFile: (file: File | undefined) => void
  setError: (message: string) => void
  failed: (issue: unknown, action: AudioRetryAction) => void
  onComplete: (recording: File) => void
}

export function useAudioRecorder({
  mountedRef,
  begin,
  setFile,
  setError,
  failed,
  onComplete,
}: RecorderOptions) {
  const [elapsed, setElapsed] = useState<number>()
  const recorder = useRef<MediaRecorder>()
  const timer = useRef<number>()

  function stop() {
    window.clearInterval(timer.current)
    const active = recorder.current
    if (active && active.state !== 'inactive') active.stop()
    active?.stream.getTracks().forEach((track) => track.stop())
    recorder.current = undefined
  }

  async function record() {
    const signal = begin()
    setElapsed(-1)
    let stream: MediaStream | undefined
    try {
      const type = ['audio/webm', 'audio/ogg', 'audio/mp4'].find((t) => MediaRecorder.isTypeSupported(t))
      if (!type) throw new Error()
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (signal.aborted) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const active = new MediaRecorder(stream, { mimeType: type })
      recorder.current = active
      const chunks: Blob[] = []
      let size = 0
      let interrupted = false
      let stopped = false
      const finalize = () => {
        if (stopped || signal.aborted || !mountedRef.current) return
        stopped = true
        stop()
        setElapsed(undefined)
        const ext = type === 'audio/mp4' ? 'm4a' : type.split('/')[1]
        const recording = new File(chunks, 'meeting.' + ext, { type })
        if (recording.size > AUDIO_FILE_LIMIT) {
          setFile(recording)
          setError('Запись превышает 100 МБ. Скачайте её и загрузите по частям.')
        } else if (interrupted) {
          if (recording.size) setFile(recording)
          failed(new Error('Запись прервалась. Проверьте микрофон.'), recording.size ? 'upload' : 'record')
        } else {
          onComplete(recording)
        }
      }
      active.ondataavailable = ({ data }) => {
        chunks.push(data)
        size += data.size
        if (size >= AUDIO_FILE_LIMIT && !signal.aborted) stop()
      }
      active.onerror = () => {
        if (signal.aborted || !mountedRef.current) return
        // MediaRecorder delivers its final dataavailable before stop, even on error.
        interrupted = true
        if (active.state === 'inactive') finalize()
        else stop()
      }
      active.onstop = finalize
      active.start(1000)
      const start = Date.now()
      setElapsed(0)
      timer.current = window.setInterval(() => {
        if (!signal.aborted && mountedRef.current) setElapsed(Date.now() - start)
      }, 1000)
    } catch {
      stream?.getTracks().forEach((track) => track.stop())
      if (signal.aborted || !mountedRef.current) return
      setElapsed(undefined)
      failed(new Error('Микрофон недоступен. Проверьте разрешение на запись или загрузите файл.'), 'record')
    }
  }

  return { elapsed, setElapsed, stop, record }
}
