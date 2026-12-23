import { useEffect, type RefObject } from 'react'
import { voiceCues } from '../model/voiceData'
import type { VoiceTrack } from '../model/voiceTracks'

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
      for (const [start, field] of voiceCues[track]) {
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
