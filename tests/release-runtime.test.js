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

test('Les overlays only trusted settings and keeps the original hash link and defaults on remount', () => {
  const runtime = load()
  const defaults = {
    apiBaseUrl: '/api', moduleUrls: { board: '/modules/board/index.js' },
    featureFlags: { ...runtime.DEFAULT_FEATURE_FLAGS, agenda: true },
  }
  const host = {
    apiBaseUrl: 'https://replica.readmepls.ru/api/',
    moduleUrls: {
      board: 'https://static.brojs.ru/meetings-board/v1.2.0/index.js',
      protocol: 'https://static.brojs.ru/meetings-board/develop/index.js',
      followup: 'https://elsewhere.test/index.js',
    },
    featureFlags: { agenda: false, followup: 'false' },
  }
  runtime.configureRelease(runtime.withHostedSettings(defaults, host))
  expect(runtime.routeHref('/board', { pathname: '/les', search: '?x=2' })).toBe('/les?x=2#/board')
  expect(runtime.getEffectiveApiBaseUrl()).toBe('https://replica.readmepls.ru/api')
  expect(runtime.configuredModuleUrls.board).toBe(host.moduleUrls.board)
  expect(runtime.configuredModuleUrls.protocol).toContain('/meetings-protocol/develop/')
  expect(runtime.configuredModuleUrls.followup).toContain('/meetings-followup/develop/')
  expect(runtime.featureFlags).toEqual({ ...defaults.featureFlags, agenda: false })
  expect(runtime.withHostedSettings(defaults, { apiBaseUrl: '/\\evil.test/api' }).apiBaseUrl).toBe('/api')
  runtime.configureRelease(defaults)
  expect(runtime.configuredModuleUrls.board).toBe('/modules/board/index.js')
  expect(runtime.featureFlags.agenda).toBe(true)
})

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

test('resolveBooleanFeature handles query overrides, BroJS { on, value } objects, primitives, global features, and defaults', () => {
  const runtime = load()
  expect(runtime.resolveBooleanFeature('agenda', {})).toBe(true)
  expect(runtime.resolveBooleanFeature('agenda', {}, false)).toBe(false)

  // BroJS admin objects
  expect(runtime.resolveBooleanFeature('agenda', { feature: { on: true, value: 'true', key: 'agenda' } })).toBe(true)
  expect(runtime.resolveBooleanFeature('agenda', { feature: { on: true, value: 'false', key: 'agenda' } })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', { feature: { on: false, value: 'true', key: 'agenda' } })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', { feature: { on: true } })).toBe(true)
  expect(runtime.resolveBooleanFeature('agenda', { feature: { on: true, value: '0' } })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', { feature: { on: true, value: '1' } })).toBe(true)

  // Primitives
  expect(runtime.resolveBooleanFeature('agenda', { feature: false })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', { feature: 'false' })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', { feature: '0' })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', { feature: 'true' })).toBe(true)

  // Query param ?ff_<key> has highest priority
  expect(runtime.resolveBooleanFeature('agenda', {
    search: '?ff_agenda=0',
    feature: { on: true, value: 'true' },
    brojsGlobal: { features: { 'meetings-intake': { agenda: true } } },
  })).toBe(false)
  expect(runtime.resolveBooleanFeature('agenda', {
    search: '?ff_agenda=on',
    feature: { on: false },
  })).toBe(true)

  // window.__brojs__.features fallback
  expect(runtime.resolveBooleanFeature('demoSeed', {
    brojsGlobal: { features: { 'meetings-intake': { demoSeed: { on: false } } } },
  })).toBe(false)
})

test('resolveConfiguredApiBaseUrl accepts trusted replica origin and relative paths, rejects untrusted hosts', () => {
  const runtime = load()
  const brojsLoc = { origin: 'https://ift-1.brojs.ru', hostname: 'ift-1.brojs.ru' }
  const vpsLoc = { origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }

  expect(runtime.resolveConfiguredApiBaseUrl('https://replica.readmepls.ru/api', vpsLoc)).toBe('https://replica.readmepls.ru/api')
  expect(runtime.resolveConfiguredApiBaseUrl('https://replica.readmepls.ru/api/', vpsLoc)).toBe('https://replica.readmepls.ru/api')
  expect(runtime.resolveConfiguredApiBaseUrl('/api', brojsLoc)).toBe('/api')
  expect(runtime.resolveConfiguredApiBaseUrl('/api/v1/', brojsLoc)).toBe('/api/v1')
  expect(runtime.resolveConfiguredApiBaseUrl({ getConfigValue: () => 'https://replica.readmepls.ru/api/' }, vpsLoc))
    .toBe('https://replica.readmepls.ru/api')

  // Reject untrusted origins / protocols / path traversal and fall back to resolveApiBaseUrl
  expect(runtime.resolveConfiguredApiBaseUrl('https://evil.example/api', vpsLoc)).toBe('/api')
  expect(runtime.resolveConfiguredApiBaseUrl('https://evil.example/api', brojsLoc)).toBe('https://replica.readmepls.ru/api')
  expect(runtime.resolveConfiguredApiBaseUrl('http://replica.readmepls.ru/api', vpsLoc)).toBe('/api')
  expect(runtime.resolveConfiguredApiBaseUrl('//evil.example/api', vpsLoc)).toBe('/api')
  expect(runtime.resolveConfiguredApiBaseUrl('/api/../secret', vpsLoc)).toBe('/api')

  // Fallback to window.__brojs__.config['meetings-intake.api']
  expect(runtime.resolveConfiguredApiBaseUrl(undefined, vpsLoc, {
    config: { 'meetings-intake.api': 'https://replica.readmepls.ru/api' },
  })).toBe('https://replica.readmepls.ru/api')
})

test('resolveConfiguredModuleUrl honors query > feature > getConfigValue > develop CDN and rejects untrusted hosts', () => {
  const runtime = load()
  const getConfigValue = (key) => ({
    'meetings-intake.module.board': 'https://static.brojs.ru/meetings-board/1.2.0/index.js',
    'meetings-intake.module.protocol': '/modules/protocol/index.js',
    'meetings-intake.module.followup': 'https://evil.example/followup.js',
  }[key])

  // Uses BroJS config URL when no query/feature override
  expect(runtime.resolveConfiguredModuleUrl('board', { getConfigValue }))
    .toBe('https://static.brojs.ru/meetings-board/1.2.0/index.js')
  expect(runtime.resolveConfiguredModuleUrl('protocol', { getConfigValue }))
    .toBe('/modules/protocol/index.js')

  // Rejects untrusted host and falls back to develop CDN
  expect(runtime.resolveConfiguredModuleUrl('followup', { getConfigValue }))
    .toBe('https://static.brojs.ru/meetings-followup/develop/index.js')

  // Rejects non-.js and traversal URLs
  expect(runtime.resolveConfiguredModuleUrl('board', { configUrl: 'https://static.brojs.ru/meetings-board/develop/index.html' }))
    .toBe('https://static.brojs.ru/meetings-board/develop/index.js')
  expect(runtime.resolveConfiguredModuleUrl('board', { configUrl: '/modules/../evil.js' }))
    .toBe('https://static.brojs.ru/meetings-board/develop/index.js')

  // Feature override takes precedence over config URL
  expect(runtime.resolveConfiguredModuleUrl('board', {
    feature: { on: true, key: 'boardVersion', value: 'f4-v1' },
    getConfigValue,
  })).toBe('https://static.brojs.ru/meetings-board/f4-v1/index.js')

  // Query override takes precedence over feature and config URL
  expect(runtime.resolveConfiguredModuleUrl('board', {
    search: '?boardVersion=f4-v2',
    feature: { on: true, key: 'boardVersion', value: 'f4-v1' },
    getConfigValue,
  })).toBe('https://static.brojs.ru/meetings-board/f4-v2/index.js')

  // window.__brojs__.config fallback
  expect(runtime.resolveConfiguredModuleUrl('board', {
    brojsGlobal: { config: { 'meetings-intake.module.board': 'https://static.brojs.ru/meetings-board/1.3.0/index.js' } },
  })).toBe('https://static.brojs.ru/meetings-board/1.3.0/index.js')
})

test('resolveFeatureFlags reads intake and remote-scoped BroJS flags with query override', () => {
  const runtime = load()
  const config = {
    getFeatureValue: (app, key) => {
      if (app === 'meetings-intake' && key === 'agenda') return { on: false }
      if (app === 'meetings-protocol' && key === 'aiParse') return { on: true, value: 'false' }
      if (app === 'meetings-followup' && key === 'monetization') return { on: false }
      if (app === 'meetings-board' && key === 'trackerCopy') return { on: true, value: 'false' }
      return undefined
    },
    getFeatures: (app) => (app === 'meetings-intake' ? { demoSeed: { on: false } } : undefined),
  }

  const flags = runtime.resolveFeatureFlags({ search: '?ff_followup=0', config })
  expect(flags).toEqual({
    agenda: false,
    followup: false,
    auth: false,
    demoSeed: false,
    aiParse: false,
    monetization: false,
    trackerCopy: false,
  })

  runtime.configureRelease({ local: false, brojs: true, featureFlags: flags })
  expect(runtime.featureFlags).toEqual(flags)
  expect(runtime.getEffectiveFeatureFlags('?ff_agenda=1').agenda).toBe(true)
})

test('auth defaults off and accepts Fire and hosted overrides', () => {
  const runtime = load()
  expect(runtime.resolveFeatureFlags().auth).toBe(false)
  const flags = runtime.resolveFeatureFlags({ config: { getFeatures: () => ({ auth: { on: true } }) } })
  expect(flags.auth).toBe(true)
  expect(runtime.withHostedSettings({ featureFlags: flags }, { featureFlags: { auth: false } }).featureFlags.auth).toBe(false)
})

test('treats unchecked BroJS product flags omitted from getFeatures(app) as false and preserves ?ff_* above hosted flags', () => {
  const runtime = load()
  const brojsConfig = {
    getFeatures: (app) => ({
      'meetings-intake': {
        followup: { on: true, value: 'true', key: 'followup' },
        aiParse: { on: true, value: 'true', key: 'aiParse' },
        monetization: { on: true, value: 'true', key: 'monetization' },
        trackerCopy: { on: true, value: 'true', key: 'trackerCopy' },
      },
      'meetings-protocol': {},
      'meetings-board': { trackerCopy: { on: true, value: 'true', key: 'trackerCopy' } },
      'meetings-followup': { monetization: { on: true, value: 'true', key: 'monetization' } },
    }[app]),
  }
  const resolved = runtime.resolveFeatureFlags({ config: brojsConfig })
  expect(resolved.agenda).toBe(false)
  expect(resolved.aiParse).toBe(false)
  expect(resolved.followup).toBe(true)
  expect(resolved.trackerCopy).toBe(true)
  expect(resolved.monetization).toBe(true)

  const hosted = runtime.withHostedSettings(
    { featureFlags: resolved },
    { featureFlags: { agenda: true, followup: true, aiParse: true, monetization: true, trackerCopy: true } },
  )
  runtime.configureRelease(hosted)
  const effective = runtime.getEffectiveFeatureFlags('?ff_agenda=0&ff_aiParse=0')
  expect(effective.agenda).toBe(false)
  expect(effective.aiParse).toBe(false)
  expect(effective.followup).toBe(true)
})
