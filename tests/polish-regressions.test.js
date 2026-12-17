const fs = require('node:fs')
const path = require('node:path')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loadTsx } = require('./load-tsx.cjs')

const pathLoc = {
  pathname: '/meetings',
  search: '',
  hash: '',
  origin: 'https://replica.readmepls.ru',
  hostname: 'replica.readmepls.ru',
}

function withLocation(loc, fn) {
  const prev = { window: global.window, location: global.location, sessionStorage: global.sessionStorage }
  global.window = { location: loc }
  global.location = loc
  global.sessionStorage = { getItem: () => null, setItem: () => {} }
  try {
    return fn()
  } finally {
    global.window = prev.window
    global.location = prev.location
    global.sessionStorage = prev.sessionStorage
  }
}

const apiStub = {
  notifyEntity: () => {},
  subscribeEntity: () => () => {},
  createApiServices: () => ({
    listMeetings: async () => [],
    listSourceMeetings: async () => [],
    getSource: async () => null,
    subscribe: () => () => {},
    notify: () => {},
    seedDemo: async () => {},
  }),
}

describe('SourcesScreen background refresh & quote positioning helpers (Q18)', () => {
  test('isRevocationStatus identifies only explicit auth/not-found revocations', () => {
    withLocation(pathLoc, () => {
      const { isRevocationStatus } = loadTsx('SourcesScreen.tsx', { './apiClient': apiStub })
      for (const status of [401, 403, 404, 410]) {
        expect(isRevocationStatus(Object.assign(new Error('denied'), { status }))).toBe(true)
      }
      for (const status of [408, 429, 500, 502, 503, 504]) {
        expect(isRevocationStatus(Object.assign(new Error('transient'), { status }))).toBe(false)
      }
      expect(isRevocationStatus(new Error('Нет связи с сервером.'))).toBe(false)
      expect(isRevocationStatus(null)).toBe(false)
    })
  })

  test('sourcePositionKey includes meetingId, segmentId and search, clearing when segmentId is absent', () => {
    withLocation(pathLoc, () => {
      const { sourcePositionKey } = loadTsx('SourcesScreen.tsx', { './apiClient': apiStub })
      expect(sourcePositionKey('m1', undefined, '')).toBeUndefined()
      expect(sourcePositionKey('m1', 's1', '')).toBe('m1:s1:')
      expect(sourcePositionKey('m1', 's1', '?quote=срок')).not.toBe(sourcePositionKey('m1', 's1', ''))
      expect(sourcePositionKey('m2', 's1', '')).not.toBe(sourcePositionKey('m1', 's1', ''))
    })
  })

  test('SourcesScreen retains authorized data on transient background errors and marks long unanchored lists', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/SourcesScreen.tsx'), 'utf8')
    expect(source).toContain('if (!background || isRevocationStatus(err))')
    expect(source).toContain('positioned.current = undefined')
    expect(source).toContain('data-long={!segmentId && source.segments.length > 100 ? "" : undefined}')
    expect(source).toContain("source && !evidence.error ? 'Не удалось обновить реплики' : 'Реплика недоступна'")
  })
})

describe('Shell navigation, skip link, motion tokens and RemoteSlot skeleton', () => {
  test('Shell renders skip link and falls back to team crumb label without backdrop-filter blur', () => {
    const html = withLocation(pathLoc, () => {
      const { IntakeEmotionProvider } = loadTsx('theme.tsx')
      const { default: Shell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
      return renderToStaticMarkup(React.createElement(IntakeEmotionProvider, null, React.createElement(Shell)))
    })
    expect(html).toContain('class="rs-skip')
    expect(html).toContain('К содержимому')
    expect(html).toContain('class="rs-crumb-root"')
    expect(html).not.toContain('backdrop-filter')
  })

  test('replicaTheme adopts shared hover and route motion tokens and RemoteSlot skeleton fits narrow viewports', () => {
    withLocation(pathLoc, () => {
      const { IntakeEmotionProvider, replicaTheme } = loadTsx('theme.tsx')
      const { LoadingCard, SkeletonBar } = loadTsx('RemoteSlot.tsx')
      expect(replicaTheme.motion.fast).toBe('120ms')
      expect(replicaTheme.motion.enter).toBe('180ms')
      const html = renderToStaticMarkup(
        React.createElement(
          IntakeEmotionProvider,
          null,
          React.createElement(LoadingCard, null, React.createElement(SkeletonBar, { $width: '40%' })),
        ),
      )
      expect(html).toContain('transition:opacity 240ms cubic-bezier(0.22, 0.61, 0.26, 1)')
      expect(html).toContain('background:#f4f6f0')
    })
    const remoteSrc = fs.readFileSync(path.join(__dirname, '../src/RemoteSlot.tsx'), 'utf8')
    expect(remoteSrc).toContain('minmax(min(100%, 220px), 1fr)')
    expect(remoteSrc).toContain('createRemoteWarmCache')
    expect(remoteSrc).toContain('prewarmRemoteSlot')
    expect(remoteSrc).toContain('SECTION_SKELETON_HEAD')
    expect(remoteSrc).toContain('LoadingCardInner')
    expect(remoteSrc).not.toContain('<h1')
    const shellSrc = fs.readFileSync(path.join(__dirname, '../src/Shell.tsx'), 'utf8')
    expect(shellSrc).toContain('isolation: isolate;')
    expect(shellSrc).toContain('prewarmRemoteSlot')
    expect(shellSrc).toContain('prewarmAgendas')
    expect(shellSrc).toContain('prewarmSources')
    expect(shellSrc).toContain('prewarmMeetings')
    expect(shellSrc).toContain('viewTransitionKey')
    expect(shellSrc).not.toContain('startViewTransition')
    expect(shellSrc).not.toContain('::view-transition-old(replica-section)')
    const screenSrc = fs.readFileSync(path.join(__dirname, '../src/Screen.tsx'), 'utf8')
    expect(screenSrc).toContain("key={displayedInvite ?? displayedResetToken ?? 'access'}")
    expect(screenSrc).toContain('GuestViewport')
  })

  test('createRemoteWarmCache evicts and disposes mounted remotes cleanly on session reset', () => {
    const { createRemoteWarmCache } = loadTsx('RemoteSlot.tsx')
    const cache = createRemoteWarmCache()
    let unmounted = 0
    let removed = 0
    const controller = new AbortController()
    cache.entries.set('board', {
      signature: 'url\0board:/board:Анна',
      outlet: { remove: () => { removed++ } },
      controller,
      mounted: { unmount: () => { unmounted++ } },
      ready: true,
      activity: {
        active: false,
        dirtyAll: true,
        dirtyEntities: new Set(['task']),
        subscribers: new Map(),
        readCache: new Map([['listTasks:[]', []]]),
      },
      callbacks: {},
    })
    cache.dispose()
    expect(cache.entries.size).toBe(0)
    expect(controller.signal.aborted).toBe(true)
    expect(unmounted).toBe(1)
    expect(removed).toBe(1)
  })
})

describe('AgendaScreen, MeetingImportScreen and Access polish regressions', () => {
  test('AgendaScreen focuses manually added topics and displays actionable empty copy', () => {
    const src = fs.readFileSync(path.join(__dirname, '../src/AgendaScreen.tsx'), 'utf8')
    expect(src).toContain('if (!source) setManualTopic(item.id)')
    expect(src).toContain('autoFocus={manualTopic === item.id}')
    expect(src).toContain('Создайте первую повестку, добавьте темы и укажите время для каждой.')
  })

  test('MeetingImportScreen retries saved list independently of form draft state', () => {
    const src = fs.readFileSync(path.join(__dirname, '../src/MeetingImportScreen.tsx'), 'utf8')
    expect(src).toMatch(/setError\(''\)\s*setAttempt\(n => n \+ 1\)/)
    expect(src).toContain('После сохранения встреча появится здесь.')
  })

  test('Access screen renders brand continuity story and registration guidance', () => {
    const html = withLocation({ ...pathLoc, pathname: '/register' }, () => {
      const { IntakeEmotionProvider } = loadTsx('theme.tsx')
      const { Access } = loadTsx('Team.tsx', { './apiClient': apiStub })
      return renderToStaticMarkup(
        React.createElement(
          IntakeEmotionProvider,
          null,
          React.createElement(Access, { session: 'ready', retry: () => {}, onSuccess: () => {}, initialRegister: true }),
        ),
      )
    })
    expect(html).toContain('class="access-story" aria-hidden="true"')
    expect(html).toContain('От слов<em>к поручениям</em>')
    expect(html).toContain('Создайте пространство для встреч и поручений. Пригласить коллег можно позже.')
  })
})
