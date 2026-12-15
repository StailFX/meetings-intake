import { ButtonBase } from '@replica/ui'
import { useEffect, useRef, useState } from 'react'
import { Icon } from './Icons'
import estimate from '../voice/estimate.mp3?inline'
import poster from '../voice/poster.mp3?inline'
import launch from '../voice/launch.mp3?inline'

const tracks = { estimate, poster, launch }
// 90 equal RMS windows per mono recording, compressed for legibility.
const waves = {
  estimate: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 13, 38, 41, 40, 41, 36, 29, 26, 24, 20, 10, 5, 7, 5, 5, 6, 6, 4, 13, 15, 27, 40, 44, 31, 21, 43, 46, 8, 25, 43, 29, 27, 34, 41, 24, 6, 27, 36, 24, 10, 14, 15, 18, 28, 29, 32, 28, 19, 7, 18, 27, 27, 27, 25, 17, 27, 29, 17, 4, 13, 15, 14, 13, 5, 13, 9, 6, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  poster: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 28, 37, 36, 36, 36, 35, 34, 29, 6, 12, 15, 13, 9, 6, 5, 3, 7, 4, 15, 40, 43, 20, 23, 18, 38, 46, 43, 41, 37, 31, 10, 9, 19, 41, 28, 7, 28, 29, 14, 9, 10, 29, 31, 17, 20, 20, 20, 19, 10, 7, 19, 27, 19, 7, 13, 20, 38, 27, 16, 8, 5, 12, 10, 8, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  launch: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 17, 36, 39, 44, 44, 35, 33, 31, 30, 28, 26, 17, 5, 4, 5, 5, 6, 6, 5, 15, 45, 34, 20, 5, 26, 46, 39, 7, 10, 14, 41, 42, 15, 4, 28, 30, 6, 11, 37, 24, 26, 30, 34, 8, 6, 12, 28, 31, 26, 15, 4, 21, 24, 25, 26, 25, 24, 22, 18, 14, 9, 14, 14, 11, 6, 4, 6, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
}
const durations = { estimate: 3.531, poster: 3.363, launch: 3.519 }

export function VoicePlayer({ track, onStart }: { track: keyof typeof tracks; onStart: () => void }) {
  const ref = useRef<HTMLAudioElement>(null)
  const wave = useRef<SVGSVGElement>(null)
  const [playing, setPlaying] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>('ready')
  const attempt = useRef(0)
  const timer = useRef<number>()

  useEffect(() => {
    const audio = ref.current
    return () => {
      attempt.current++
      window.clearTimeout(timer.current)
      audio?.pause()
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    const audio = ref.current!
    let frame = 0
    function update() {
      if (audio.duration) wave.current?.style.setProperty('--played', (100 * audio.currentTime / audio.duration) + '%')
      frame = requestAnimationFrame(update)
    }
    update()
    return () => cancelAnimationFrame(frame)
  }, [playing])

  async function toggle() {
    const audio = ref.current!
    if (!audio.paused) return audio.pause()
    onStart()
    const id = ++attempt.current
    if (status === 'failed') audio.load()
    setStatus('ready')
    timer.current = window.setTimeout(() => setStatus('loading'), 400)
    try {
      await audio.play()
      if (attempt.current === id) setStatus('ready')
    } catch (error) {
      if (attempt.current === id && (error as Error).name !== 'AbortError') setStatus('failed')
    } finally {
      if (attempt.current === id) window.clearTimeout(timer.current)
    }
  }

  return <div className="audio">
    <audio ref={ref} src={tracks[track]} preload="none"
      onPlaying={() => setPlaying(true)}
      onTimeUpdate={event => setSeconds(Math.floor(event.currentTarget.currentTime))}
      onPause={() => {
        attempt.current++
        window.clearTimeout(timer.current)
        setStatus('ready')
        setPlaying(false)
      }}
      onEnded={() => { wave.current?.style.removeProperty('--played'); setSeconds(0) }} />
    <ButtonBase className="play" aria-label={playing ? 'Пауза' : status === 'failed' ? 'Повторить' : 'Прослушать реплику'} onClick={toggle}>
      <Icon name={playing ? 'pause' : 'play'} size={22} />
    </ButtonBase>
    {status === 'failed' ? <span role="alert">Не удалось включить звук. Текст примера доступен ниже.</span> :
      <>
        <svg ref={wave} className="wave" viewBox="0 0 360 50" preserveAspectRatio="none" aria-hidden="true">
          {['base', 'elapsed'].map(part => <g key={part} className={part}>
            {waves[track].map((h,i) => <rect key={i} x={i*4} y={25-h/2} width="2.55" height={h} rx="1.25"/>)}
          </g>)}
        </svg>
        <span className="duration">{status === 'loading' ? 'Загрузка…' : '0:0' + (playing || seconds ? seconds : Math.floor(durations[track]))}</span>
      </>}
  </div>
}
