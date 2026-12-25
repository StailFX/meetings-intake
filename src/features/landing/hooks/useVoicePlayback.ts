import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { isVoiceAbortError } from '../model/voiceData'
import { cachedTrack, loadTrack, type VoiceTrack } from '../model/voiceTracks'
import { useVoiceCues } from './useVoiceCues'

export function useVoicePlayback(track: VoiceTrack, onStart: () => void, onCue: (part?: string) => void) {
  const ref = useRef<HTMLAudioElement>(null)
  const wave = useRef<SVGSVGElement>(null)
  const [src, setSrc] = useState<string | undefined>(() => cachedTrack(track))
  const [playing, setPlaying] = useState(false)
  const [seconds, setSeconds] = useState<number>()
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>('ready')
  const attempt = useRef(0)
  const timer = useRef<number>()

  useEffect(() => {
    const ready = cachedTrack(track)
    setSrc(ready)
    setPlaying(false)
    setSeconds(undefined)
    setStatus('ready')
    let active = true
    if (ready === undefined) {
      void loadTrack(track)
        .then((url) => { if (active) setSrc(url) })
        .catch(() => { /* preload is best-effort; explicit play() surfaces load failures */ })
    }
    const audio = ref.current
    return () => {
      active = false
      attempt.current++
      window.clearTimeout(timer.current)
      audio?.pause()
    }
  }, [track])

  useVoiceCues(playing, track, ref, wave, onCue)

  async function play(restart: boolean) {
    const audio = ref.current
    if (!audio) return
    onStart()
    window.clearTimeout(timer.current)
    const id = ++attempt.current
    setStatus('ready')
    timer.current = window.setTimeout(() => setStatus('loading'), 400)
    try {
      if (!audio.getAttribute('src')) {
        const loaded = await loadTrack(track)
        if (attempt.current !== id) return
        flushSync(() => setSrc(loaded))
      } else if (status === 'failed') {
        audio.load()
      }
      if (restart) {
        if (audio.currentTime !== 0) audio.currentTime = 0
        setSeconds(0)
        wave.current?.style.removeProperty('--played')
      }
      await audio.play()
      if (attempt.current === id) setStatus('ready')
    } catch (error) {
      if (attempt.current === id && !isVoiceAbortError(error)) setStatus('failed')
    } finally {
      if (attempt.current === id) window.clearTimeout(timer.current)
    }
  }

  function pause() {
    attempt.current++
    window.clearTimeout(timer.current)
    setStatus((current) => (current === 'loading' ? 'ready' : current))
    ref.current?.pause()
  }

  function toggle() {
    if (status === 'loading') return
    if (ref.current?.paused) return void play(false)
    onCue()
    ref.current?.pause()
  }

  function onAudioPause(audio: HTMLAudioElement) {
    if (!audio.paused) return
    attempt.current++
    window.clearTimeout(timer.current)
    setStatus('ready')
    setPlaying(false)
  }

  return { ref, wave, src, playing, setPlaying, seconds, setSeconds, status, play, pause, toggle, onAudioPause }
}
