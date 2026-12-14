const fs = require('node:fs')
const path = require('node:path')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loadTsx } = require('./load-tsx.cjs')

const apiStub = {
  notifyEntity: () => {},
  subscribeEntity: () => () => {},
  createApiServices: () => ({
    listMeetings: async () => [],
    subscribe: () => () => {},
    notify: () => {},
    seedDemo: async () => {},
  }),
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

const pathLoc = { pathname: '/meetings', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }

describe('agenda save keeps the hash-routing prefix', () => {
  test('agendaLocation keeps /meetings-intake# and /les# prefixes in hash mode', () => {
    withLocation(pathLoc, () => {
      const { agendaLocation } = loadTsx('AgendaScreen.tsx', { './apiClient': apiStub })
      expect(agendaLocation('a 1', { pathname: '/meetings-intake/', search: '', hash: '#/agendas/new' }, true))
        .toBe('/meetings-intake/#/agendas/a%201')
      expect(agendaLocation('abc', { pathname: '/les', search: '?tab=settings', hash: '#/agendas' }, true))
        .toBe('/les?tab=settings#/agendas/abc')
      expect(agendaLocation('abc', { pathname: '/agendas', search: '', hash: '' }, false)).toBe('/agendas/abc')
    })
  })

  test('AgendaScreen never writes a bare agenda path into history or location', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/AgendaScreen.tsx'), 'utf8')
    const writes = source.match(/(?:replaceState|pushState|location\.assign)\([^\n]*/g) || []
    expect(writes.length).toBeGreaterThan(0)
    for (const call of writes) expect(call).not.toMatch(/agendaLink\(/)
    expect(source).toMatch(/history\.replaceState\(null, '', agendaLocation\(saved\.id\)\)/)
  })
})

describe('mobile shell layout', () => {
  function shellCss() {
    return withLocation(pathLoc, () => {
      const { IntakeEmotionProvider } = loadTsx('theme.tsx')
      const { default: Shell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
      return renderToStaticMarkup(React.createElement(IntakeEmotionProvider, null, React.createElement(Shell)))
    })
  }

  function emotionClass(html, marker) {
    const match = new RegExp(`class="${marker} ([\\w-]+)"`).exec(html)
    if (!match) throw new Error(`No Emotion class for ${marker}`)
    return match[1]
  }

  function mediaBody(html, query, className) {
    const re = new RegExp(`@media \\(${query}\\)\\{\\.${className}\\{([^}]*)\\}`)
    return (re.exec(html) || [])[1] || ''
  }

  test('responsive rules live in the styled components so they win the cascade', () => {
    const html = shellCss()
    expect(mediaBody(html, 'max-width: 900px', emotionClass(html, 'rs-shell'))).toContain('display:block')
    expect(mediaBody(html, 'max-width: 900px', emotionClass(html, 'rs-side'))).toMatch(/position:sticky;.*width:100%/)
    expect(mediaBody(html, 'max-width: 900px', emotionClass(html, 'rs-side-inner'))).toContain('position:static')
    expect(mediaBody(html, 'max-width: 900px', emotionClass(html, 'rs-top'))).toContain('display:none')
    expect(mediaBody(html, 'max-width: 600px', emotionClass(html, 'rs-main'))).toContain('padding:16px 12px 36px')
    expect(mediaBody(html, 'max-width: 1180px', emotionClass(html, 'rs-shell'))).toContain('grid-template-columns:204px')
  })
})

describe('ShellErrorBoundary', () => {
  test('a crashed section becomes an ErrorState with retry and a way back to meetings', () => {
    withLocation(pathLoc, () => {
      const { IntakeEmotionProvider } = loadTsx('theme.tsx')
      const { ShellErrorBoundary, ErrorState } = loadTsx('ShellErrorBoundary.tsx')
      const derived = ShellErrorBoundary.getDerivedStateFromError(new Error('boom'))
      expect(derived.error.message).toBe('boom')
      expect(ShellErrorBoundary.getDerivedStateFromProps({ resetKey: '/board' }, { error: derived.error, attempt: 0, resetKey: '/protocols' }))
        .toEqual({ error: null, resetKey: '/board' })
      expect(ShellErrorBoundary.getDerivedStateFromProps({ resetKey: '/board' }, { error: derived.error, attempt: 0, resetKey: '/board' }))
        .toBeNull()

      const html = renderToStaticMarkup(React.createElement(IntakeEmotionProvider, null,
        React.createElement(ErrorState, { title: 'Раздел «Доска поручений» не открылся', message: 'x', onRetry: () => {}, onHome: () => {} })))
      expect(html).toContain('role="alert"')
      const actions = [...html.matchAll(/<button type="button"[^>]*><span>([^<]+)<\/span><\/button>/g)]
      expect(actions.map(match => match[1])).toEqual(['Повторить', 'К списку встреч'])
    })
  })

  test('Shell wraps the stage in the boundary', () => {
    const source = fs.readFileSync(path.join(__dirname, '../src/Shell.tsx'), 'utf8')
    expect(source).toMatch(/<StageContainer[^>]*>\s*<ShellErrorBoundary/)
    expect(source).toMatch(/<\/ShellErrorBoundary>\s*<\/StageContainer>/)
  })
})
