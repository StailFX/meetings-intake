const fs = require('node:fs')
const ts = require('typescript')
const vm = require('node:vm')
const hostFeature = require('../.tasks/fixtures/brojs_board_feature_sample.json')['meetings-intake'].boardVersion

function load() {
  const exports = {}
  const source = fs.readFileSync(require.resolve('../src/releaseRuntime.ts'), 'utf8')
  new Function('exports', ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(exports)
  return exports
}

test('only safe versioned remote assets can be selected independently', () => {
  const runtime = load()
  expect(runtime.boardModuleUrl('f4-v2', 'f4-v1')).toBe('https://static.brojs.ru/meetings-board/f4-v2/index.js')
  expect(runtime.boardModuleUrl('develop', 'f4-v1')).toBe('https://static.brojs.ru/meetings-board/develop/index.js')
  expect(runtime.boardModuleUrl('https://evil.example/x.js', 'f4-v1')).toContain('/f4-v1/')
  expect(runtime.boardModuleUrl('../evil', 'f4-v1')).toContain('/f4-v1/')
  expect(runtime.remoteModuleUrl('protocol', 'develop')).toBe('https://static.brojs.ru/meetings-protocol/develop/index.js')
  expect(runtime.remoteModuleUrl('followup', { on: true, key: 'followupVersion', value: 'f4-v1' }))
    .toBe('https://static.brojs.ru/meetings-followup/f4-v1/index.js')
})

test('develop shell defaults remotes to develop and honors host rollback features', () => {
  const runtime = load()
  expect(runtime.RELEASE_VERSION).toBe('develop')
  expect(runtime.DEFAULT_REMOTE_VERSION).toBe('develop')
  expect(runtime.DEFAULT_BOARD_VERSION).toBe('develop')
  expect(runtime.boardVersion).toBe('develop')
  expect(runtime.protocolVersion).toBe('develop')
  expect(runtime.followupVersion).toBe('develop')

  runtime.configureRelease(true, hostFeature)
  expect(runtime.boardVersion).toBe('f4-v1')
  expect(runtime.sandbox).toBe(true)

  runtime.configureRelease({ local: false, brojs: true, boardVersion: 'f4-v2', protocolVersion: 'develop' })
  expect(runtime.sandbox).toBe(false)
  expect(runtime.brojsHost).toBe(true)
  expect(runtime.boardVersion).toBe('f4-v2')
  expect(runtime.protocolVersion).toBe('develop')
  expect(runtime.followupVersion).toBe('develop')
})

test.each(['develop', 'f4-v1', 'f4-v2'])('keeps legacy string and active host feature %s', value => {
  const runtime = load()
  for (const requested of [value, { on: true, key: 'boardVersion', value }]) {
    runtime.configureRelease(true, requested)
    expect(runtime.boardVersion).toBe(value)
    expect(runtime.boardModuleUrl(requested, 'develop')).toBe(`https://static.brojs.ru/meetings-board/${value}/index.js`)
  }
})

test.each([
  undefined, null, false, '', '../evil', 'https://evil.example/x.js', 'a/b', {}, [],
  { on: false, key: 'boardVersion', value: 'f4-v1' },
  { on: 'true', key: 'boardVersion', value: 'f4-v1' },
  { on: true, key: 'other', value: 'f4-v1' },
  { on: true, value: 'f4-v1' },
  { on: true, key: 'boardVersion', value: 'https://evil.example/x.js' },
  { on: true, key: 'boardVersion', value: '../evil' }
])('rejects inactive or invalid board feature %p', requested => {
  const runtime = load()
  runtime.configureRelease(true, 'f4-v1')
  runtime.configureRelease(true, requested)
  expect(runtime.boardVersion).toBe('develop')
  expect(runtime.boardModuleUrl(requested, 'f4-v1')).toBe('https://static.brojs.ru/meetings-board/f4-v1/index.js')
})

test('detects BroJS hosts, live VPS API base URL, and explicit sandbox opt-in', () => {
  const runtime = load()
  expect(runtime.isBrojsHost({ origin: 'https://ift-1.brojs.ru' })).toBe(true)
  expect(runtime.isBrojsHost({ origin: 'https://static.brojs.ru' })).toBe(true)
  expect(runtime.isBrojsHost({ origin: 'https://replica.readmepls.ru' })).toBe(false)
  expect(runtime.isBrojsHost({ origin: 'http://localhost:5173' })).toBe(false)

  expect(runtime.resolveApiBaseUrl({ origin: 'https://ift-1.brojs.ru' })).toBe('https://replica.readmepls.ru/api')
  expect(runtime.resolveApiBaseUrl({ origin: 'https://static.brojs.ru' })).toBe('https://replica.readmepls.ru/api')
  expect(runtime.resolveApiBaseUrl({ origin: 'https://replica.readmepls.ru' })).toBe('/api')
  expect(runtime.resolveApiBaseUrl({ origin: 'http://localhost:5173' })).toBe('/api')

  expect(runtime.isSandboxRequested({ search: '' })).toBe(false)
  expect(runtime.isSandboxRequested({ search: '?boardVersion=f4-v1' })).toBe(false)
  expect(runtime.isSandboxRequested({ search: '?sandbox=1' })).toBe(true)
  expect(runtime.isSandboxRequested({ search: '?sandbox=true' })).toBe(true)
  expect(runtime.isSandboxRequested({ search: '?sandbox=0' })).toBe(false)
})

test('resolves remote versions with query > feature > window.__brojs__ > develop precedence', () => {
  const runtime = load()
  const brojsGlobal = { features: { 'meetings-intake': { boardVersion: 'f4-v1', protocolVersion: 'f4-v2' } } }
  expect(runtime.resolveRemoteVersion('boardVersion', { brojsGlobal })).toBe('f4-v1')
  expect(runtime.resolveRemoteVersion('boardVersion', {
    feature: { on: true, key: 'boardVersion', value: 'f4-v2' },
    brojsGlobal,
  })).toBe('f4-v2')
  expect(runtime.resolveRemoteVersion('boardVersion', {
    search: '?boardVersion=develop',
    feature: { on: true, key: 'boardVersion', value: 'f4-v2' },
    brojsGlobal,
  })).toBe('develop')
  expect(runtime.resolveRemoteVersion('followupVersion', { brojsGlobal })).toBe('develop')
})

test.each([
  ['develop', '', 'develop', 'develop'],
  ['f4-v3', '', 'f4-v3', 'f4-v2'],
  ['f4-v2', '', 'f4-v2', 'f4-v2'],
  ['f4-v1', '', 'f4-v1', 'f4-v1'],
  ['f4-v3', '?shellVersion=f4-v2&boardVersion=f4-v1', 'f4-v2', 'f4-v1'],
  ['f4-v3', '?shellVersion=f4-v1&boardVersion=f4-v1', 'f4-v1', 'f4-v1'],
  ['f4-v3', '?boardVersion=f4-v3', 'f4-v3', 'f4-v2'],
  ['f4-v3', '?boardVersion=https://evil.example/x.js', 'f4-v3', 'f4-v2'],
  ['f4-v3', '?shellVersion=https://evil.example/x.js', 'f4-v1', 'f4-v1']
])('preview %s %s requests shell %s and board %s', (pathVersion, search, shell, board) => {
  let config
  const html = fs.readFileSync(require.resolve('../public/preview.html'), 'utf8')
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
  vm.runInNewContext(script, {
    URLSearchParams,
    location: { pathname: `/meetings-intake/${pathVersion}/preview.html`, search },
    fireapp: value => { config = value }
  })
  expect(config.apps['meetings-intake'].version).toBe(shell)
  expect(config.features['meetings-intake'].boardVersion).toBe(board)
})

test('hash routing preserves Fire pathname and picks /protocols live vs /meetings in sandbox', () => {
  const runtime = load()
  const location = { pathname: '/meetings-intake/develop/preview.html', search: '', hash: '#/sources/m/segments/r%3As1?revisionId=r&quote=test' }
  expect(runtime.readRoute(location, true)).toBe('/sources/m/segments/r%3As1?revisionId=r&quote=test')
  expect(runtime.routeHref('/meetings/m', location, true)).toBe('/meetings-intake/develop/preview.html#/meetings/m')
  expect(runtime.routeHref('/sources/m/segments/r%3As1?revisionId=r&quote=test', location, true))
    .toBe('/meetings-intake/develop/preview.html#/sources/m/segments/r%3As1?revisionId=r&quote=test')
  expect(runtime.routeHref('', location, true) + '/sources/m/segments/r%3As1')
    .toBe('/meetings-intake/develop/preview.html#/sources/m/segments/r%3As1')
  expect(runtime.readRoute({ pathname: '/meetings/m', search: '?a=b' }, false)).toBe('/meetings/m?a=b')

  runtime.configureRelease({ local: false, brojs: true })
  expect(runtime.readRoute({ pathname: '/meetings-intake', search: '', hash: '' })).toBe('/protocols')
  expect(runtime.routeHref('/board', { pathname: '/meetings-intake', search: '', hash: '' })).toBe('/meetings-intake#/board')

  runtime.configureRelease({ local: true, brojs: true })
  expect(runtime.readRoute({ pathname: '/meetings-intake', search: '?sandbox=1', hash: '' })).toBe('/meetings')
})
