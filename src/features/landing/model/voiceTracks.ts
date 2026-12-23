import { evictFailedSystemChunk } from '../../../systemRetry'
import estimate from '../../../voice/estimate.mp3?inline'

export type VoiceTrack = 'estimate' | 'poster' | 'launch'

type TrackSources = {
  estimate: string
  poster: () => Promise<{ default: string }>
  launch: () => Promise<{ default: string }>
}

export function createTrackLoader(sources: TrackSources) {
  const resolved = new Map<VoiceTrack, string>([['estimate', sources.estimate]])
  const pending = new Map<VoiceTrack, Promise<string>>()

  function cachedTrack(track: VoiceTrack): string | undefined {
    return resolved.get(track)
  }

  function loadTrack(track: VoiceTrack): Promise<string> {
    const ready = resolved.get(track)
    if (ready !== undefined) return Promise.resolve(ready)
    if (track === 'estimate') return Promise.resolve(sources.estimate)
    const inflight = pending.get(track)
    if (inflight) return inflight
    const loader = track === 'poster' ? sources.poster : sources.launch
    const request = loader()
      .then(mod => {
        resolved.set(track, mod.default)
        pending.delete(track)
        return mod.default
      })
      .catch(error => {
        pending.delete(track)
        evictFailedSystemChunk(error)
        throw error
      })
    pending.set(track, request)
    return request
  }

  return { cachedTrack, loadTrack }
}

const defaultTracks = createTrackLoader({
  estimate,
  poster: () => import('../tracks/poster'),
  launch: () => import('../tracks/launch'),
})

export const cachedTrack = defaultTracks.cachedTrack
export const loadTrack = defaultTracks.loadTrack
