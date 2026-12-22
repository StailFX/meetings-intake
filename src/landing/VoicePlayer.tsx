import { ButtonBase } from '@replica/ui'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from './Icons'
import { cachedTrack, loadTrack, type VoiceTrack } from './voiceTracks'
import {
  formatVoiceSeconds,
  isVoiceAbortError,
  useVoiceCues,
  voiceDurations,
  voiceWavePaths,
} from './voicePlayerHelpers'

type Props = {
  track: VoiceTrack
  onStart: () => void
  onCue: (part?: string) => void
}

export type VoicePlayerHandle = { replay: () => void; pause: () => void }

export const VoicePlayer = forwardRef<VoicePlayerHandle, Props>(function VoicePlayer({ track, onStart, onCue }, handle) {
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
      void loadTrack(track).then((url) => {
        if (active) setSrc(url)
      }).catch(() => {})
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

  useImperativeHandle(handle, () => ({
    replay: () => void play(true),
    pause: () => {
      attempt.current++
      window.clearTimeout(timer.current)
      setStatus((current) => (current === 'loading' ? 'ready' : current))
      ref.current?.pause()
    },
  }))

  function toggle() {
    if (status === 'loading') return
    if (ref.current?.paused) return void play(false)
    onCue()
    ref.current?.pause()
  }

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

  return <div className="audio">
    <audio ref={ref} src={src} preload="none"
      onPlaying={(event) => {
        setSeconds(Math.floor(event.currentTarget.currentTime))
        setPlaying(true)
      }}
      onTimeUpdate={(event) => setSeconds(Math.floor(event.currentTarget.currentTime))}
      onPause={(event) => {
        if (!event.currentTarget.paused) return
        attempt.current++
        window.clearTimeout(timer.current)
        setStatus('ready')
        setPlaying(false)
      }}
      onEnded={() => { wave.current?.style.removeProperty('--played'); setSeconds(undefined) }} />
    <ButtonBase className="play" aria-label={playing ? 'Пауза' : status === 'failed' ? 'Повторить' : 'Прослушать реплику'} onClick={toggle}>
      <Icon name={playing ? 'pause' : 'play'} size={22} />
    </ButtonBase>
    {status === 'failed' ? <span role="alert">Не удалось включить звук. Текст примера доступен ниже.</span> :
      <>
        <svg ref={wave} className="wave" strokeWidth="2.55" strokeLinecap="round" viewBox="0 0 360 50" preserveAspectRatio="none" aria-hidden="true">
          <path className="base" d={voiceWavePaths[track]} />
          <path className="elapsed" d={voiceWavePaths[track]} />
        </svg>
        <span className="duration">{status === 'loading' ? 'Загрузка…' : formatVoiceSeconds(seconds ?? Math.floor(voiceDurations[track]))}</span>
      </>}
  </div>
})
