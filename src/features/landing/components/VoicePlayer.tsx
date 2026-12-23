import { ButtonBase } from '@replica/ui'
import { forwardRef, useImperativeHandle } from 'react'
import { useVoicePlayback } from '../hooks/useVoicePlayback'
import { formatVoiceSeconds, voiceDurations, voiceWavePaths } from '../model/voiceData'
import type { VoiceTrack } from '../model/voiceTracks'
import { Icon } from './Icons'

type Props = {
  track: VoiceTrack
  onStart: () => void
  onCue: (part?: string) => void
}

export type VoicePlayerHandle = { replay: () => void; pause: () => void }

export const VoicePlayer = forwardRef<VoicePlayerHandle, Props>(function VoicePlayer({ track, onStart, onCue }, handle) {
  const player = useVoicePlayback(track, onStart, onCue)

  useImperativeHandle(handle, () => ({
    replay: () => void player.play(true),
    pause: player.pause,
  }))

  return <div className="audio">
    <audio ref={player.ref} src={player.src} preload="none"
      onPlaying={(event) => {
        player.setSeconds(Math.floor(event.currentTarget.currentTime))
        player.setPlaying(true)
      }}
      onTimeUpdate={(event) => player.setSeconds(Math.floor(event.currentTarget.currentTime))}
      onPause={(event) => player.onAudioPause(event.currentTarget)}
      onEnded={() => { player.wave.current?.style.removeProperty('--played'); player.setSeconds(undefined) }} />
    <ButtonBase className="play" aria-label={player.playing ? 'Пауза' : player.status === 'failed' ? 'Повторить' : 'Прослушать реплику'} onClick={player.toggle}>
      <Icon name={player.playing ? 'pause' : 'play'} size={22} />
    </ButtonBase>
    {player.status === 'failed' ? <span role="alert">Не удалось включить звук. Текст примера доступен ниже.</span> :
      <>
        <svg ref={player.wave} className="wave" strokeWidth="2.55" strokeLinecap="round" viewBox="0 0 360 50" preserveAspectRatio="none" aria-hidden="true">
          <path className="base" d={voiceWavePaths[track]} />
          <path className="elapsed" d={voiceWavePaths[track]} />
        </svg>
        <span className="duration">{player.status === 'loading' ? 'Загрузка…' : formatVoiceSeconds(player.seconds ?? Math.floor(voiceDurations[track]))}</span>
      </>}
  </div>
})
