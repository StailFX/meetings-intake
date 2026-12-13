const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

const srcDir = path.resolve(__dirname, '../src')

function loadTsx(filename, extraStubs = {}) {
  const cache = new Map()

  function resolveModule(specifier, fromDir) {
    if (Object.prototype.hasOwnProperty.call(extraStubs, specifier)) {
      return extraStubs[specifier]
    }
    if (!specifier.startsWith('.')) {
      return require(specifier)
    }
    const base = path.resolve(fromDir, specifier)
    if (specifier.endsWith('.mp3?inline')) {
      const file = base.slice(0, -'?inline'.length)
      return 'data:audio/mpeg;base64,' + fs.readFileSync(file, 'base64')
    }
    const candidates = [
      base,
      `${base}.tsx`,
      `${base}.ts`,
      `${base}.json`,
      path.join(base, 'index.tsx'),
      path.join(base, 'index.ts'),
    ]
    const file = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile())
    if (!file) throw new Error(`Cannot resolve ${specifier} from ${fromDir}`)
    if (file.endsWith('.json')) return require(file)
    if (cache.has(file)) return cache.get(file)

    const source = fs.readFileSync(file, 'utf8').replaceAll('import.meta.env', '({})')
    const { outputText } = ts.transpileModule(source, {
      fileName: file,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    })
    const mod = { exports: {} }
    cache.set(file, mod.exports)
    const localRequire = (req) => resolveModule(req, path.dirname(file))
    new Function('exports', 'require', 'module', '__filename', '__dirname', outputText)(
      mod.exports,
      localRequire,
      mod,
      file,
      path.dirname(file),
    )
    cache.set(file, mod.exports)
    return mod.exports
  }

  return resolveModule(`./${filename}`, srcDir)
}

module.exports = { loadTsx }
