const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

const srcDir = path.resolve(__dirname, '../src')

function loadModule(relPath) {
  const cache = new Map()

  function resolveModule(specifier, fromDir) {
    if (!specifier.startsWith('.')) {
      return require(specifier)
    }
    const base = path.resolve(fromDir, specifier)
    const candidates = [
      base,
      `${base}.tsx`,
      `${base}.ts`,
      path.join(base, 'index.tsx'),
      path.join(base, 'index.ts'),
    ]
    const file = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile())
    if (!file) throw new Error(`Cannot resolve ${specifier} from ${fromDir}`)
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

  return resolveModule(`./${relPath}`, srcDir)
}

test('workspaceSlice reducer updates actor, roles, toast, seeding, and flags cleanly', () => {
  const storeMod = loadModule('store/index.ts')
  const store = storeMod.createWorkspaceStore({ actor: 'Анна' })

  expect(storeMod.selectActor(store.getState())).toBe('Анна')
  expect(storeMod.selectRoles(store.getState())).toEqual(['Редактор', 'Анна', 'Олег'])
  expect(storeMod.selectToast(store.getState())).toBe('')
  expect(storeMod.selectSeeding(store.getState())).toBe(false)
  expect(storeMod.selectFlags(store.getState())).toEqual({
    agenda: true,
    followup: true,
    auth: false,
    demoSeed: true,
    aiParse: true,
    monetization: true,
    trackerCopy: true,
  })

  store.dispatch(storeMod.setActor('Олег'))
  expect(storeMod.selectActor(store.getState())).toBe('Олег')

  store.dispatch(storeMod.setRoles(['Анна', '  Анна  ', 'Игорь', '', '   ']))
  expect(storeMod.selectRoles(store.getState())).toEqual(['Анна', 'Игорь'])

  store.dispatch(storeMod.setRoles([]))
  expect(storeMod.selectRoles(store.getState())).toEqual(['Редактор', 'Анна', 'Олег'])

  store.dispatch(storeMod.setToast('Примеры добавлены'))
  expect(storeMod.selectToast(store.getState())).toBe('Примеры добавлены')

  store.dispatch(storeMod.setSeeding(true))
  expect(storeMod.selectSeeding(store.getState())).toBe(true)

  store.dispatch(storeMod.setFlags({ agenda: false, demoSeed: false }))
  expect(storeMod.selectFlags(store.getState())).toEqual({
    agenda: false,
    followup: true,
    auth: false,
    demoSeed: false,
    aiParse: true,
    monetization: true,
    trackerCopy: true,
  })
  expect(storeMod.selectWorkspace(store.getState()).actor).toBe('Олег')
})

test('createWorkspaceStore isolates independent store instances and reads stored actor from sessionStorage', () => {
  const prevStorage = global.sessionStorage
  try {
    global.sessionStorage = {
      getItem: (key) => (key === 'replica.shell.actor.v1' ? 'Редактор' : null),
      setItem: () => {},
    }
    const storeMod = loadModule('store/index.ts')
    const storeA = storeMod.createWorkspaceStore()
    const storeB = storeMod.createWorkspaceStore()

    expect(storeMod.selectActor(storeA.getState())).toBe('Редактор')
    storeA.dispatch(storeMod.setActor('Анна'))
    expect(storeMod.selectActor(storeA.getState())).toBe('Анна')
    expect(storeMod.selectActor(storeB.getState())).toBe('Редактор')
  } finally {
    global.sessionStorage = prevStorage
  }
})

test('setRoles deduplicates participant names case-insensitively and aligns stored actor case', () => {
  const storeMod = loadModule('store/index.ts')
  const store = storeMod.createWorkspaceStore({ actor: 'АННА' })

  store.dispatch(storeMod.setRoles(['Редактор', 'Анна', 'АННА', 'анна', 'Олег']))

  expect(storeMod.selectRoles(store.getState())).toEqual(['Редактор', 'Анна', 'Олег'])
  expect(storeMod.selectActor(store.getState())).toBe('Анна')
})
