import { useEffect, type RefObject } from 'react'
import type { VoiceTrack } from './voiceTracks'

// 90 equal RMS windows per mono recording, compressed for legibility.
const waves = {
  estimate: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 13, 38, 41, 40, 41, 36, 29, 26, 24, 20, 10, 5, 7, 5, 5, 6, 6, 4, 13, 15, 27, 40, 44, 31, 21, 43, 46, 8, 25, 43, 29, 27, 34, 41, 24, 6, 27, 36, 24, 10, 14, 15, 18, 28, 29, 32, 28, 19, 7, 18, 27, 27, 27, 25, 17, 27, 29, 17, 4, 13, 15, 14, 13, 5, 13, 9, 6, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  poster: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 28, 37, 36, 36, 36, 35, 34, 29, 6, 12, 15, 13, 9, 6, 5, 3, 7, 4, 15, 40, 43, 20, 23, 18, 38, 46, 43, 41, 37, 31, 10, 9, 19, 41, 28, 7, 28, 29, 14, 9, 10, 29, 31, 17, 20, 20, 20, 19, 10, 7, 19, 27, 19, 7, 13, 20, 38, 27, 16, 8, 5, 12, 10, 8, 5, 4, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
  launch: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 17, 36, 39, 44, 44, 35, 33, 31, 30, 28, 26, 17, 5, 4, 5, 5, 6, 6, 5, 15, 45, 34, 20, 5, 26, 46, 39, 7, 10, 14, 41, 42, 15, 4, 28, 30, 6, 11, 37, 24, 26, 30, 34, 8, 6, 12, 28, 31, 26, 15, 4, 21, 24, 25, 26, 25, 24, 22, 18, 14, 9, 14, 14, 11, 6, 4, 6, 4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
}

export const voiceDurations = { estimate: 3.531, poster: 3.363, launch: 3.519 }

// Approximate phrase boundaries in seconds, including the silence in each clip.
const cues = {
  estimate: [[.42, 'name'], [.94, 'date'], [1.48, 'action'], [3.05, undefined]],
  poster: [[.42, 'name'], [1.01, 'action'], [2.16, 'date'], [2.86, undefined]],
  launch: [[.41, 'name'], [.98, 'date'], [1.69, 'action'], [3.02, undefined]],
} as const

function wavePath(samples: number[]) {
  return samples.map((h, i) => `M${i * 4 + 2} ${25 - h / 2 + 1}v${h - 2}`).join('')
}

export const voiceWavePaths = {
  estimate: wavePath(waves.estimate),
  poster: wavePath(waves.poster),
  launch: wavePath(waves.launch),
}

export function formatVoiceSeconds(value: number) {
  const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function isVoiceAbortError(error: unknown) {
  return (error instanceof Error || (typeof DOMException !== 'undefined' && error instanceof DOMException))
    && error.name === 'AbortError'
}

export function useVoiceCues(
  playing: boolean,
  track: VoiceTrack,
  audioRef: RefObject<HTMLAudioElement>,
  waveRef: RefObject<SVGSVGElement>,
  onCue: (part?: string) => void,
) {
  useEffect(() => {
    if (!playing) return
    const audio = audioRef.current
    if (!audio) return
    const element: HTMLAudioElement = audio
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let previous: string | undefined
    function update() {
      if (motion.matches || element.paused) return
      const time = element.currentTime
      if (element.duration) waveRef.current?.style.setProperty('--played', (100 * time / element.duration) + '%')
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
  }, [playing, track, audioRef, waveRef, onCue])
}
