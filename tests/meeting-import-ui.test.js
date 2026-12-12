const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const srcDir = path.resolve(__dirname, '../src')

function loadTsx(filename, extraStubs = {}) {
  const cache = new Map()

  function resolveModule(specifier, fromDir) {
    if (Object.prototype.hasOwnProperty.call(extraStubs, specifier)) {
      return extraStubs[specifier]
    }
    if (specifier.endsWith('.css?inline')) {
      const cssPath = path.resolve(fromDir, specifier.slice(0, -'?inline'.length))
      return { __esModule: true, default: fs.readFileSync(cssPath, 'utf8') }
    }
    if (!specifier.startsWith('.')) {
      return require(specifier)
    }
    const base = path.resolve(fromDir, specifier)
    const candidates = [base, `${base}.tsx`, `${base}.ts`, `${base}.json`]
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

function countMainTags(html) {
  return (html.match(/<main\b/g) || []).length
}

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

test('MeetingImportScreen omits nested <main> when embedded and keeps <main> when standalone', () => {
  global.window = { location: { pathname: '/meetings', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' } }
  try {
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', { './apiClient': apiStub })
    const embeddedHtml = renderToStaticMarkup(React.createElement(MeetingImportScreen, { embedded: true }))
    expect(countMainTags(embeddedHtml)).toBe(0)
    expect(embeddedHtml).toContain('<section class="replica-import" aria-label="Импорт и список встреч">')

    const standaloneHtml = renderToStaticMarkup(React.createElement(MeetingImportScreen, {}))
    expect(countMainTags(standaloneHtml)).toBe(1)
    expect(standaloneHtml).toContain('<main class="replica-import">')
  } finally {
    delete global.window
  }
})

test('Shell renders exactly one <main> landmark on /meetings and #/meetings', () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const prevSessionStorage = global.sessionStorage
  try {
    global.sessionStorage = { getItem: () => null, setItem: () => {} }

    const pathLoc = {
      pathname: '/meetings',
      search: '',
      hash: '',
      origin: 'https://replica.readmepls.ru',
      hostname: 'replica.readmepls.ru',
    }
    global.window = { location: pathLoc }
    global.location = pathLoc
    const { default: PathShell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
    const pathHtml = renderToStaticMarkup(React.createElement(PathShell))
    expect(countMainTags(pathHtml)).toBe(1)
    expect(pathHtml).toContain('<section class="replica-import" aria-label="Импорт и список встреч">')

    const hashLoc = {
      pathname: '/meetings-intake/',
      search: '',
      hash: '#/meetings',
      origin: 'https://ift-1.brojs.ru',
      hostname: 'ift-1.brojs.ru',
    }
    global.window = { location: hashLoc }
    global.location = hashLoc
    const runtimeMod = loadTsx('releaseRuntime.ts')
    runtimeMod.configureRelease({ local: false, brojs: true })
    const { default: HashShell } = loadTsx('Shell.tsx', { './releaseRuntime': runtimeMod, './apiClient': apiStub })
    const hashHtml = renderToStaticMarkup(React.createElement(HashShell))
    expect(countMainTags(hashHtml)).toBe(1)
    expect(hashHtml).toContain('<section class="replica-import" aria-label="Импорт и список встреч">')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
    global.sessionStorage = prevSessionStorage
  }
})

test('meetingImport.css follows Replica forest-green tokens and mobile ergonomics', () => {
  const css = fs.readFileSync(path.join(srcDir, 'meetingImport.css'), 'utf8')
  expect(css).toContain('#103f36')
  expect(css).toContain('#165247')
  expect(css).toContain('#d5dfd4')
  expect(css).toContain('#172e29')
  expect(css).toContain('#526961')
  expect(css).toContain('min-height: 40px')
  expect(css).toContain('font-size: 16px')
  expect(css).toMatch(/\.ri-list\s*\{[^}]*list-style:\s*none/)
  expect(css).not.toMatch(/#1d4ed8|#153f72|#275fb4/i)
  expect(css).toContain('.ri-workspace-grid')
  expect(css).toContain('appearance: none')
  expect(css).toContain('prefers-reduced-motion: reduce')
})

test('Shell renders clean Russian copy, avatar badge, live status, and stage transition without technical jargon', () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const prevSessionStorage = global.sessionStorage
  try {
    global.sessionStorage = { getItem: () => 'Анна', setItem: () => {} }
    const loc = {
      pathname: '/meetings',
      search: '',
      hash: '',
      origin: 'https://replica.readmepls.ru',
      hostname: 'replica.readmepls.ru',
    }
    global.window = { location: loc }
    global.location = loc
    const { default: LiveShell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
    const liveHtml = renderToStaticMarkup(React.createElement(LiveShell))
    expect(liveHtml).toContain('Рабочее пространство')
    expect(liveHtml).toContain('Загрузить примеры')
    expect(liveHtml).toContain('class="rs-avatar"')
    expect(liveHtml).toContain('>А</span>')
    expect(liveHtml).toContain('class="rs-stage"')
    expect(liveHtml).not.toMatch(/PostgreSQL|GigaChat-Max|из ТЗ|IndexedDB|серверном пространстве/i)

    const sbLoc = {
      pathname: '/meetings-intake/',
      search: '?sandbox=1',
      hash: '#/protocols',
      origin: 'https://ift-1.brojs.ru',
      hostname: 'ift-1.brojs.ru',
    }
    global.window = { location: sbLoc }
    global.location = sbLoc
    const runtimeMod = loadTsx('releaseRuntime.ts')
    runtimeMod.configureRelease({ local: true, brojs: true })
    const { default: SandboxShell } = loadTsx('Shell.tsx', { './releaseRuntime': runtimeMod, './apiClient': apiStub })
    const sandboxHtml = renderToStaticMarkup(React.createElement(SandboxShell))
    expect(sandboxHtml).toContain('Локальный режим — данные сохраняются только в этом браузере.')
    expect(sandboxHtml).toContain('Перейти в общее пространство')
    expect(sandboxHtml).toContain('Автоматический разбор протокола доступен в общем пространстве команды.')
    expect(sandboxHtml).not.toMatch(/PostgreSQL|GigaChat|IndexedDB|из ТЗ|серверном пространстве/i)
  } finally {
    global.window = prevWindow
    global.location = prevLocation
    global.sessionStorage = prevSessionStorage
  }
})

test('shell.css and agenda.css include custom controls, tabular numerals, and reduced-motion support', () => {
  const shellCss = fs.readFileSync(path.join(srcDir, 'shell.css'), 'utf8')
  const agendaCss = fs.readFileSync(path.join(srcDir, 'agenda.css'), 'utf8')
  for (const css of [shellCss, agendaCss]) {
    expect(css).toContain('appearance: none')
    expect(css).toContain('tabular-nums')
    expect(css).toContain('prefers-reduced-motion: reduce')
  }
  expect(shellCss).toContain('@keyframes rsViewEnter')
  expect(shellCss).toContain('@keyframes rsToastIn')
  expect(shellCss).toContain('.rs-skeleton')
  expect(agendaCss).toContain('@keyframes raWaveBreathe')
})
