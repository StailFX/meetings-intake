const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loadTsx } = require('./load-tsx.cjs')

function withLocation(loc, fn) {
  const prev = { window: global.window, location: global.location, sessionStorage: global.sessionStorage, matchMedia: global.matchMedia }
  const matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  global.window = { location: loc, history: { state: null, replaceState() {}, pushState() {} }, scrollTo() {}, addEventListener() {}, removeEventListener() {}, matchMedia }
  global.location = loc
  global.matchMedia = matchMedia
  global.sessionStorage = { getItem: () => null, setItem() {}, removeItem() {} }
  try {
    return fn()
  } finally {
    global.window = prev.window
    global.location = prev.location
    global.matchMedia = prev.matchMedia
    global.sessionStorage = prev.sessionStorage
  }
}

describe('voiceTracks lazy audio loader', () => {
  test('keeps estimate cached synchronously and loads poster and launch on demand', async () => {
    let posterLoads = 0
    let launchLoads = 0
    const tracks = loadTsx('landing/voiceTracks.ts', {
      './tracks/poster': { __esModule: true, default: 'data:audio/mpeg;base64,POSTER' },
      './tracks/launch': { __esModule: true, default: 'data:audio/mpeg;base64,LAUNCH' },
    })
    expect(tracks.cachedTrack('estimate')).toMatch(/^data:audio\/mpeg;base64,/)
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
    const tracks = loadTsx('landing/voiceTracks.ts')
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
    const { evictFailedSystemChunk } = loadTsx('systemRetry.ts')
    const deleted = []
    const prevWindow = global.window
    global.window = { System: { resolve: url => url, delete: url => deleted.push(url) } }
    try {
      // Error #3: direct child chunk from index.js -> only child evicted, never index.js
      evictFailedSystemChunk(new Error('Error loading https://static.brojs.ru/meetings-intake/1.6.3/assets/poster-123.js from https://static.brojs.ru/meetings-intake/1.6.3/index.js (SystemJS Error#3)'))
      // Error #3: transitive meetingApi chunk from Shell chunk -> both evicted
      evictFailedSystemChunk(new Error('Error loading https://static.brojs.ru/meetings-intake/1.6.3/assets/meetingApi-abc.js from https://static.brojs.ru/meetings-intake/1.6.3/assets/Shell-xyz.js (SystemJS Error#3)'))
      // Error #2: Module did not instantiate
      evictFailedSystemChunk(new Error('Module https://static.brojs.ru/meetings-intake/1.6.3/assets/launch-456.js did not instantiate (SystemJS Error#2)'))
      // Error #4 / #7: comma loading <url>
      evictFailedSystemChunk(new Error('502 Bad Gateway, loading https://static.brojs.ru/meetings-intake/1.6.3/assets/Shell-xyz.js (SystemJS Error#7)'))
      evictFailedSystemChunk(new Error('unrelated error'))
    } finally {
      global.window = prevWindow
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

describe('Screen guest gate keeps Workspace Shell out of guest renders', () => {
  test('renders Landing on / and Access on /login, /register, /invite without loading Shell', () => {
    const brojsLoc = { pathname: '/les', search: '', hash: '', origin: 'https://ift-1.brojs.ru', hostname: 'ift-1.brojs.ru' }
    withLocation(brojsLoc, () => {
      const runtime = loadTsx('releaseRuntime.ts')
      runtime.configureRelease({ brojs: true, local: false, featureFlags: { auth: true } })
      const apiStub = {
        readSessionToken: () => null,
        expireTeamSession: () => {},
        getIdentity: async () => null,
        signIn: async () => { throw new Error('unused') },
        subscribeUnauthorized: () => () => {},
      }
      const guestAccess = loadTsx('GuestAccess.tsx', { './releaseRuntime': runtime, './apiClient': apiStub })

      let shellLoaded = false
      const makeScreen = (sessionValue) => loadTsx('Screen.tsx', {
        './releaseRuntime': runtime,
        './apiClient': apiStub,
        './GuestAccess': {
          ...guestAccess,
          useSession: () => ({
            session: sessionValue,
            account: typeof sessionValue === 'object' ? sessionValue : null,
            setSession: () => {},
            retry: () => {},
          }),
        },
        './Shell': new Proxy({}, {
          get() {
            shellLoaded = true
            throw new Error('Shell must not be loaded for guests')
          },
        }),
      }).default

      const LandingScreen = makeScreen('login')
      const homeHtml = renderToStaticMarkup(React.createElement(LandingScreen))
      expect(homeHtml).toContain('Встреча прошла.')
      expect(homeHtml).toContain('Что дальше?')
      expect(shellLoaded).toBe(false)

      brojsLoc.hash = '#/login'
      const loginHtml = renderToStaticMarkup(React.createElement(makeScreen('login')))
      expect(loginHtml).toContain('Вход')
      expect(loginHtml).not.toContain('Встреча прошла.')
      expect(shellLoaded).toBe(false)

      brojsLoc.hash = '#/register'
      const registerHtml = renderToStaticMarkup(React.createElement(makeScreen('login')))
      expect(registerHtml).toContain('Регистрация команды')
      expect(shellLoaded).toBe(false)

      brojsLoc.hash = '#/invite/abc123'
      const inviteHtml = renderToStaticMarkup(React.createElement(makeScreen({
        role: 'owner',
        user: { id: '1', name: 'Анна', email: 'a@example.org' },
        team: { id: 't', name: 'Лес' },
        permissions: ['read'],
      })))
      expect(inviteHtml).toContain('Принять приглашение')
      expect(shellLoaded).toBe(false)

      brojsLoc.hash = ''
      const loadingHtml = renderToStaticMarkup(React.createElement(makeScreen('loading')))
      expect(loadingHtml).toContain('role="status"')
      expect(loadingHtml).toContain('aria-busy="true"')
      expect(loadingHtml).toContain('data-tone="dark"')
      expect(loadingHtml).toContain('Реплика')
      expect(loadingHtml).toContain('Открываем Реплику…')
      expect(shellLoaded).toBe(false)

      brojsLoc.hash = '#/board'
      const workspaceLoadingHtml = renderToStaticMarkup(React.createElement(makeScreen('loading')))
      expect(workspaceLoadingHtml).toContain('role="status"')
      expect(workspaceLoadingHtml).toContain('aria-busy="true"')
      expect(workspaceLoadingHtml).toContain('data-tone="light"')
      expect(workspaceLoadingHtml).toContain('Загружаем рабочее пространство…')
      expect(shellLoaded).toBe(false)
    })
  })

  test('entry preserves all public SystemJS exports and delegates meeting readers lazily', async () => {
    const calls = []
    const entry = loadTsx('entry.tsx', {
      './apiClient': {
        readSessionToken: () => null,
        expireTeamSession: () => {},
        getIdentity: async () => null,
        signIn: async () => { throw new Error('unused') },
        subscribeUnauthorized: () => () => {},
      },
      './meetingApi': {
        getMeeting: async (id, rev) => { calls.push(['getMeeting', id, rev]); return { id } },
        getSegment: async (m, s) => { calls.push(['getSegment', m, s]); return { id: s } },
        listMeetings: async () => { calls.push(['listMeetings']); return [] },
      },
    })
    expect(typeof entry.default?.default).toBe('function')
    expect(typeof entry.mount).toBe('function')
    expect(typeof entry.mountHosted).toBe('function')
    expect(typeof entry.unmount).toBe('function')
    expect(await entry.getMeeting('m1', 'r1')).toEqual({ id: 'm1' })
    expect(await entry.getSegment('m1', 'r1:s1')).toEqual({ id: 'r1:s1' })
    expect(await entry.listMeetings()).toEqual([])
    expect(calls).toEqual([
      ['getMeeting', 'm1', 'r1'],
      ['getSegment', 'm1', 'r1:s1'],
      ['listMeetings'],
    ])
  })
})
