const fs = require('node:fs')
const ts = require('typescript')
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
