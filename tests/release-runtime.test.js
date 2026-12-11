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
test('only own versioned board assets can be selected independently', () => {
  const runtime = load()
  expect(runtime.boardModuleUrl('f4-v2', 'f4-v1')).toBe('https://static.brojs.ru/meetings-board/f4-v2/index.js')
  expect(runtime.boardModuleUrl('https://evil.example/x.js', 'f4-v1')).toContain('/f4-v1/')
  expect(runtime.boardModuleUrl('f4-v1', 'f4-v2')).toContain('/f4-v1/')
})
test('v3 shell defaults independently to the v2 board', () => {
  const runtime = load()
  expect(runtime.RELEASE_VERSION).toBe('f4-v3')
  expect(runtime.DEFAULT_BOARD_VERSION).toBe('f4-v2')
  expect(runtime.boardVersion).toBe('f4-v2')
  runtime.configureRelease(true, hostFeature)
  expect(runtime.boardVersion).toBe('f4-v1')
  expect(runtime.sandbox).toBe(true)
  runtime.configureRelease(false)
  expect(runtime.boardVersion).toBe('f4-v2')
  expect(runtime.sandbox).toBe(false)
})
test.each(['f4-v1', 'f4-v2'])('keeps legacy string and active host feature %s', value => {
  const runtime = load()
  for (const requested of [value, { on: true, key: 'boardVersion', value }]) {
    runtime.configureRelease(true, requested)
    expect(runtime.boardVersion).toBe(value)
    expect(runtime.boardModuleUrl(requested, 'f4-v2')).toBe(`https://static.brojs.ru/meetings-board/${value}/index.js`)
  }
})
test.each([
  undefined, null, false, 'f4-v3', 'https://evil.example/x.js', {}, [],
  { on: false, key: 'boardVersion', value: 'f4-v1' },
  { on: 'true', key: 'boardVersion', value: 'f4-v1' },
  { on: true, key: 'other', value: 'f4-v1' },
  { on: true, value: 'f4-v1' },
  { on: true, key: 'boardVersion', value: 'https://evil.example/x.js' },
  { on: true, key: 'boardVersion', value: 'f4-v3' }
])('rejects inactive or invalid board feature %p', requested => {
  const runtime = load()
  runtime.configureRelease(true, 'f4-v1')
  runtime.configureRelease(true, requested)
  expect(runtime.boardVersion).toBe('f4-v2')
  expect(runtime.boardModuleUrl(requested, 'f4-v1')).toBe('https://static.brojs.ru/meetings-board/f4-v1/index.js')
})
test.each([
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
test('sandbox links retain their versioned Fire pathname and revision query', () => {
  const runtime = load()
  const location = { pathname: '/meetings-intake/f4-v2/preview.html', search: '', hash: '#/sources/m/segments/r%3As1?revisionId=r&quote=test' }
  expect(runtime.readRoute(location, true)).toBe('/sources/m/segments/r%3As1?revisionId=r&quote=test')
  expect(runtime.routeHref('/meetings/m', location, true)).toBe('/meetings-intake/f4-v2/preview.html#/meetings/m')
  expect(runtime.routeHref('/sources/m/segments/r%3As1?revisionId=r&quote=test', location, true))
    .toBe('/meetings-intake/f4-v2/preview.html#/sources/m/segments/r%3As1?revisionId=r&quote=test')
  expect(runtime.routeHref('', location, true) + '/sources/m/segments/r%3As1')
    .toBe('/meetings-intake/f4-v2/preview.html#/sources/m/segments/r%3As1')
  expect(runtime.readRoute({ pathname: '/meetings/m', search: '?a=b' }, false)).toBe('/meetings/m?a=b')
})
