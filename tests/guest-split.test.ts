/** @jest-environment jsdom */
import * as tracks from '../src/features/landing/model/voiceTracks'
import { evictFailedSystemChunk } from '../src/systemRetry'

describe('voiceTracks lazy audio loader', () => {
  test('keeps estimate cached synchronously and loads poster and launch on demand', async () => {
    let posterLoads = 0
    let launchLoads = 0
    expect(tracks.cachedTrack('poster')).toBeUndefined()
    expect(tracks.cachedTrack('launch')).toBeUndefined()

    const custom = tracks.createTrackLoader({
      estimate: 'data:audio/mpeg;base64,ESTIMATE',
      poster: async () => { posterLoads++; return { default: 'data:audio/mpeg;base64,POSTER' } },
      launch: async () => { launchLoads++; return { default: 'data:audio/mpeg;base64,LAUNCH' } },
    })
    expect(custom.cachedTrack('estimate')).toBe('data:audio/mpeg;base64,ESTIMATE')
    expect(custom.cachedTrack('poster')).toBeUndefined()
    expect(posterLoads).toBe(0)

    const [a, b] = await Promise.all([custom.loadTrack('poster'), custom.loadTrack('poster')])
    expect(a).toBe('data:audio/mpeg;base64,POSTER')
    expect(b).toBe('data:audio/mpeg;base64,POSTER')
    expect(posterLoads).toBe(1)
    expect(custom.cachedTrack('poster')).toBe('data:audio/mpeg;base64,POSTER')
    expect(await custom.loadTrack('poster')).toBe('data:audio/mpeg;base64,POSTER')
    expect(posterLoads).toBe(1)

    expect(await custom.loadTrack('launch')).toBe('data:audio/mpeg;base64,LAUNCH')
    expect(launchLoads).toBe(1)
  })

  test('clears a failed track load so a subsequent retry can succeed', async () => {
    let calls = 0
    const custom = tracks.createTrackLoader({
      estimate: 'data:audio/mpeg;base64,ESTIMATE',
      poster: async () => {
        calls++
        if (calls === 1) throw new Error('offline')
        return { default: 'data:audio/mpeg;base64,RECOVERED' }
      },
      launch: async () => ({ default: 'data:audio/mpeg;base64,LAUNCH' }),
    })

    await expect(custom.loadTrack('poster')).rejects.toThrow('offline')
    expect(custom.cachedTrack('poster')).toBeUndefined()
    expect(await custom.loadTrack('poster')).toBe('data:audio/mpeg;base64,RECOVERED')
    expect(calls).toBe(2)
  })

  test('evicts failed SystemJS chunk URLs and parent asset chunks without evicting index.js', () => {
    const deleted: string[] = []
    const previous = window.System
    window.System = { import: jest.fn(), resolve: url => url, delete: url => deleted.push(url) }
    try {
      // Error #3: direct child chunk from index.js -> only child evicted, never index.js
      evictFailedSystemChunk(new Error('Error loading https://static.brojs.ru/meetings-intake/1.6.3/assets/poster-123.js from https://static.brojs.ru/meetings-intake/1.6.3/index.js (SystemJS Error#3)'))
      // Error #3: transitive meetingApi chunk from Shell chunk -> both evicted
      evictFailedSystemChunk(new Error('Error loading https://static.brojs.ru/meetings-intake/1.6.3/assets/meetingApi-abc.js from https://static.brojs.ru/meetings-intake/1.6.3/assets/Shell-xyz.js (SystemJS Error#3)'))
      // Error #2: Module did not instantiate
      evictFailedSystemChunk(new Error('Module https://static.brojs.ru/meetings-intake/1.6.3/assets/launch-456.js did not instantiate (SystemJS Error#2)'))
      // Error #4 / #7: comma loading <url> with trailing punctuation stripped
      evictFailedSystemChunk(new Error('502 Bad Gateway, loading https://static.brojs.ru/meetings-intake/1.6.3/assets/Shell-xyz.js.'))
      evictFailedSystemChunk(new Error('unrelated error'))
    } finally {
      window.System = previous
    }
    expect(deleted).toEqual([
      'https://static.brojs.ru/meetings-intake/1.6.3/assets/poster-123.js',
      'https://static.brojs.ru/meetings-intake/1.6.3/assets/meetingApi-abc.js',
      'https://static.brojs.ru/meetings-intake/1.6.3/assets/Shell-xyz.js',
      'https://static.brojs.ru/meetings-intake/1.6.3/assets/launch-456.js',
      'https://static.brojs.ru/meetings-intake/1.6.3/assets/Shell-xyz.js',
    ])
  })
})
