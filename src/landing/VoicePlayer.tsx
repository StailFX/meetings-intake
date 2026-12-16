import { ButtonBase } from '@replica/ui'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from './Icons'
import { cachedTrack, loadTrack, type VoiceTrack } from './voiceTracks'
// 90 equal RMS windows per mono recording, compressed for legibility.
const waves = {
  estimate: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 13, 38, 41, 40, 41, 36, 29, 26, 24, 20, 10, 5, 7, 5, 5, 6, 6, 4, 13, 15, 27, 40, 44, 31, 21, 43, 46, 8, 25, 43, 29, 27, 34, 41, 24, 6, 27, 36, 24, 10, 14, 15, 18, 28, 29, 32, 28, 19, 7, 18, 27, 27, 27, 25, 17, 27, 29, 17, 4, 13, 15, 14, 13, 5, 13, 9, 6, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  poster: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 28, 37, 36, 36, 36, 35, 34, 29, 6, 12, 15, 13, 9, 6, 5, 3, 7, 4, 15, 40, 43, 20, 23, 18, 38, 46, 43, 41, 37, 31, 10, 9, 19, 41, 28, 7, 28, 29, 14, 9, 10, 29, 31, 17, 20, 20, 20, 19, 10, 7, 19, 27, 19, 7, 13, 20, 38, 27, 16, 8, 5, 12, 10, 8, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  launch: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 17, 36, 39, 44, 44, 35, 33, 31, 30, 28, 26, 17, 5, 4, 5, 5, 6, 6, 5, 15, 45, 34, 20, 5, 26, 46, 39, 7, 10, 14, 41, 42, 15, 4, 28, 30, 6, 11, 37, 24, 26, 30, 34, 8, 6, 12, 28, 31, 26, 15, 4, 21, 24, 25, 26, 25, 24, 22, 18, 14, 9, 14, 14, 11, 6, 4, 6, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
}
const durations = { estimate: 3.531, poster: 3.363, launch: 3.519 }

// Approximate phrase boundaries in seconds, including the silence in each clip.
const cues = {
  estimate: [[.42, 'name'], [.94, 'date'], [1.48, 'action'], [3.05, undefined]],
  poster: [[.42, 'name'], [1.01, 'action'], [2.16, 'date'], [2.86, undefined]],
  launch: [[.41, 'name'], [.98, 'date'], [1.69, 'action'], [3.02, undefined]],
} as const

function wavePath(samples: number[]) {
  return samples.map((h, i) => `M${i * 4 + 2} ${25 - h / 2 + 1}v${h - 2}`).join('')
}

const paths = { estimate: wavePath(waves.estimate), poster: wavePath(waves.poster), launch: wavePath(waves.launch) }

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
      void loadTrack(track).then(url => {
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

  useEffect(() => {
    if (!playing) return
    const audio = ref.current!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let previous: string | undefined
    function update() {
      if (motion.matches || audio.paused) return
      const time = audio.currentTime
      if (audio.duration) wave.current?.style.setProperty('--played', (100 * time / audio.duration) + '%')
      let part: string | undefined
      for (const [start, field] of cues[track]) {
        if (time < start) break
        part = field
      }
      if (part !== previous) {
        previous = part
        onCue(part)
      }
      frame = requestAnimationFrame(update)
    }
    function syncMotion() {
      cancelAnimationFrame(frame)
      previous = undefined
      onCue()
      update()
    }
    motion.addEventListener('change', syncMotion)
    update()
    return () => {
      motion.removeEventListener('change', syncMotion)
      cancelAnimationFrame(frame)
      onCue()
    }
  }, [playing, track, onCue])

  useImperativeHandle(handle, () => ({
    replay: () => void play(true),
    pause: () => {
      attempt.current++
      window.clearTimeout(timer.current)
      setStatus(current => (current === 'loading' ? 'ready' : current))
      ref.current?.pause()
    },
  }))

  function toggle() {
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
      if (attempt.current === id && (error as Error | undefined)?.name !== 'AbortError') setStatus('failed')
    } finally {
      if (attempt.current === id) window.clearTimeout(timer.current)
    }
  }

  return <div className="audio">
    <audio ref={ref} src={src} preload="none"
      onPlaying={event => {
        setSeconds(Math.floor(event.currentTarget.currentTime))
        setPlaying(true)
      }}
      onTimeUpdate={event => setSeconds(Math.floor(event.currentTarget.currentTime))}
      onPause={event => {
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
          <path className="base" d={paths[track]}/>
          <path className="elapsed" d={paths[track]}/>
        </svg>
        <span className="duration">{status === 'loading' ? 'Загрузка…' : '0:0' + (seconds ?? Math.floor(durations[track]))}</span>
      </>}
  </div>
})
