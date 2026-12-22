import * as runtime from '../src/releaseRuntime'
import fs from 'node:fs'
import { JSDOM } from 'jsdom'

beforeEach(() => runtime.configureRelease(false))

test('Les overlays only trusted settings and keeps the original hash link and defaults on remount', () => {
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
    featureFlags: { agenda: false, followup: 'false' as unknown as boolean },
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

test('accepts custom trusted HTTPS CDN moduleUrls matching lesSettings contract (P0-3)', () => {
  const custom = {
    protocol: 'https://cdn.company.example/meetings-protocol/v1.3.0/index.js',
    board: 'https://cdn.company.example/meetings-board/develop/index.js',
    followup: 'https://cdn.company.example/meetings-followup/f4-v2/index.js',
  }
  runtime.configureRelease(runtime.withHostedSettings({}, { moduleUrls: custom }))
  expect(runtime.configuredModuleUrls).toEqual(custom)
})

test.each([
  'https://other.example/other-app/v1/index.js',
  'https://user:pass@static.brojs.ru/meetings-board/v1/index.js',
  'https://static.brojs.ru:8443/meetings-board/v1/index.js',
  'javascript:alert(1)',
  'http://static.brojs.ru/meetings-board/v1/index.js',
  'https://static.brojs.ru/meetings-board/v1/index.js?version=2',
  'https://static.brojs.ru/meetings-board/v1/index.js#other',
  'https://static.brojs.ru/meetings-board/../index.js',
  'https://static.brojs.ru/meetings-board/v1/../v2/index.js',
  'https://static.brojs.ru/meetings-board/v1/other.js',
  'https://static.brojs.ru/meetings-board/v1/assets/index.js',
  'https://static.brojs.ru/meetings-board/v%2F2/index.js',
  'https://static.brojs.ru/meetings-board/v 2/index.js',
  'https://static.brojs.ru/meetings-board/index.js',
  '/modules/protocol/v1/index.js',
  '/modules/board/v1/bundle.js',
  '//outside.example/board/index.js',
  '/modules/board/../index.js',
  '',
])('an invalid board address never replaces the working board or breaks followup (%s)', board => {
  const local = '/modules/board/index.js'
  const followup = 'https://static.brojs.ru/meetings-followup/v2/index.js'
  runtime.configureRelease(runtime.withHostedSettings({ moduleUrls: { board: local } }, {
    moduleUrls: { board, followup },
  }))
  expect(runtime.configuredModuleUrls.board).toBe(local)
  expect(runtime.configuredModuleUrls.followup).toBe(followup)
})

test('remounting without host settings clears previous addresses and flags', () => {
  runtime.configureRelease({ moduleUrls: { board: '/modules/board/v1/index.js' }, featureFlags: { agenda: false } })
  expect(runtime.configuredModuleUrls.board).toBe('/modules/board/v1/index.js')
  runtime.configureRelease(true)
  expect(runtime.configuredModuleUrls.board).toBe('https://static.brojs.ru/meetings-board/develop/index.js')
  expect(runtime.featureFlags.agenda).toBe(true)
})

test('detects BroJS hosts, live VPS API base URL, and explicit sandbox opt-in', () => {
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

test.each(['1.7.1', 'develop', 'f4-v3'])('preview loads the current %s build despite old version parameters', version => {
  const fireapp = jest.fn()
  const page = new JSDOM(fs.readFileSync(require.resolve('../public/preview.html'), 'utf8'), {
    url: `https://static.brojs.ru/meetings-intake/${version}/preview.html?shellVersion=bad&boardVersion=v1`,
    runScripts: 'dangerously',
    beforeParse(window) { Object.assign(window, { fireapp }) },
  })
  try {
    expect(fireapp).toHaveBeenCalledWith(expect.objectContaining({
      apps: { 'meetings-intake': { name: 'meetings-intake', version } },
    }))
    expect(fireapp.mock.calls[0][0].features?.['meetings-intake']?.boardVersion).toBeUndefined()
  } finally {
    page.window.close()
  }
})

test('hash routing preserves Fire pathname and picks /protocols live vs /meetings in sandbox', () => {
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
  expect(runtime.resolveConfiguredApiBaseUrl('https://replica.readmepls.ru/api/../secret', vpsLoc)).toBe('/api')
  expect(runtime.resolveConfiguredApiBaseUrl('https://user:pass@replica.readmepls.ru/api', vpsLoc)).toBe('/api')

  // Fallback to window.__brojs__.config['meetings-intake.api']
  expect(runtime.resolveConfiguredApiBaseUrl(undefined, vpsLoc, {
    config: { 'meetings-intake.api': 'https://replica.readmepls.ru/api' },
  })).toBe('https://replica.readmepls.ru/api')
})

test('resolveFeatureFlags reads intake and remote-scoped BroJS flags with query override', () => {
  const config = {
    getFeatureValue: (app: string, key: string) => {
      if (app === 'meetings-intake' && key === 'agenda') return { on: false }
      if (app === 'meetings-protocol' && key === 'aiParse') return { on: true, value: 'false' }
      if (app === 'meetings-followup' && key === 'monetization') return { on: false }
      if (app === 'meetings-board' && key === 'trackerCopy') return { on: true, value: 'false' }
      return undefined
    },
    getFeatures: (app: string) => (app === 'meetings-intake' ? { demoSeed: { on: false } } : undefined),
  }

  const flags = runtime.resolveFeatureFlags({ search: '?ff_followup=0', config })
  expect(flags).toEqual({
    landing: true,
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
  expect(runtime.resolveFeatureFlags().auth).toBe(false)
  const flags = runtime.resolveFeatureFlags({ config: { getFeatures: () => ({ auth: { on: true } }) } })
  expect(flags.auth).toBe(true)
  expect(runtime.withHostedSettings({ featureFlags: flags }, { featureFlags: { auth: false } }).featureFlags?.auth).toBe(false)
})

test('treats unchecked BroJS product flags omitted from getFeatures(app) as false and preserves ?ff_* above hosted flags', () => {
  const brojsConfig = {
    getFeatures: (app: string) => ({
      'meetings-intake': {
        followup: { on: true, value: 'true', key: 'followup' },
        aiParse: { on: true, value: 'true', key: 'aiParse' },
        monetization: { on: true, value: 'true', key: 'monetization' },
        trackerCopy: { on: true, value: 'true', key: 'trackerCopy' },
      },
      'meetings-protocol': {},
      'meetings-board': { trackerCopy: { on: true, value: 'true', key: 'trackerCopy' } },
      'meetings-followup': { monetization: { on: true, value: 'true', key: 'monetization' } },
    } as Record<string, Record<string, unknown>>)[app],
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
