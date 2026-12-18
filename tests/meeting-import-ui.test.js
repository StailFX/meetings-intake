const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { Provider } = require('react-redux')
const { renderToStaticMarkup } = require('react-dom/server')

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
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', { './apiClient': apiStub })
    const embeddedHtml = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(MeetingImportScreen, { embedded: true })),
    )
    expect(countMainTags(embeddedHtml)).toBe(0)
    expect(embeddedHtml).toMatch(/<section[^>]*class="[^"]*\breplica-import\b[^"]*"[^>]*aria-label="Импорт и список встреч"/)
    expect(embeddedHtml).toContain('data-emotion="ri')
    expect(embeddedHtml).toContain('role="tablist" aria-label="Ввод расшифровки"')
    expect(embeddedHtml).toContain('aria-haspopup="dialog"')
    expect(embeddedHtml).toContain('role="combobox"')
    expect(embeddedHtml).not.toMatch(/<select|type="date"/)

    const standaloneHtml = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(MeetingImportScreen, {})),
    )
    expect(countMainTags(standaloneHtml)).toBe(1)
    expect(standaloneHtml).toContain('Загрузка встреч…')
    expect(standaloneHtml).not.toContain('Пока нет сохранённых встреч.')
    const renderAudio = shared => renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(MeetingImportScreen, { shared, initialSource: 'audio' })),
    )
    expect(renderAudio(false)).not.toContain('Записать с микрофона')
    const audio = renderAudio(true)
    expect(audio.indexOf('role="tablist"')).toBeLessThan(audio.indexOf('Название'))
    expect(audio).toContain('Записать с микрофона')
    expect(audio).toContain('в карточке встречи')
    expect(audio).toContain('черновик протокола')
    expect(audio).toMatch(/<form[^>]*novalidate/i)
    expect(standaloneHtml).toMatch(/<main[^>]*class="[^"]*\breplica-import\b[^"]*"/)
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
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    const { default: PathShell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
    const pathHtml = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(PathShell)),
    )
    expect(countMainTags(pathHtml)).toBe(1)
    expect(pathHtml).toMatch(/<section[^>]*class="[^"]*\breplica-import\b[^"]*"[^>]*aria-label="Импорт и список встреч"/)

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
    const hashHtml = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(HashShell)),
    )
    expect(countMainTags(hashHtml)).toBe(1)
    expect(hashHtml).toMatch(/<section[^>]*class="[^"]*\breplica-import\b[^"]*"[^>]*aria-label="Импорт и список встреч"/)
  } finally {
    global.window = prevWindow
    global.location = prevLocation
    global.sessionStorage = prevSessionStorage
  }
})

test('MeetingImportScreen Emotion styles follow Replica forest-green tokens and mobile ergonomics', () => {
  global.window = { location: { pathname: '/meetings', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' } }
  try {
    const { IntakeEmotionProvider, replicaTheme } = loadTsx('theme.tsx')
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', { './apiClient': apiStub })
    const html = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(MeetingImportScreen, { embedded: true })),
    )
    expect(replicaTheme.pine).toBe('#103f36')
    expect(replicaTheme.pineHover).toBe('#165247')
    expect(replicaTheme.pineDeep).toBe('#0a2b25')
    expect(replicaTheme.lime).toBe('#d8f6a2')
    expect(html).toContain('data-emotion="ri')
    expect(html).toContain('#103f36')
    expect(html).toContain('#165247')
    expect(html).toContain('#d5dfd4')
    expect(html).toContain('#172e29')
    expect(html).toContain('#526961')
    expect(html).toContain('min-height:40px')
    expect(html).toContain('font-size:16px')
    expect(html).toMatch(/\.ri-list\{[^}]*list-style:none/)
    expect(html).not.toMatch(/#1d4ed8|#153f72|#275fb4/i)
    expect(html).toContain('.ri-workspace-grid')
    expect(html).toContain('appearance:none')
    expect(html).toContain('prefers-reduced-motion: reduce')
  } finally {
    delete global.window
  }
})

test('Shell renders clean Russian copy, avatar badge, no demo actions, Emotion styles, and stage transition without technical jargon', () => {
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
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    const { default: LiveShell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
    const liveHtml = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(LiveShell)),
    )
    expect(liveHtml).toContain('data-emotion="ri')
    expect(liveHtml).toContain('Рабочее пространство')
    expect(liveHtml).not.toContain('Загрузить примеры')
    expect(liveHtml).not.toContain('rs-seed-side')
    expect(liveHtml.match(/Рабочее пространство/g)).toHaveLength(1)
    expect(liveHtml).toContain('class="rs-avatar"')
    expect(liveHtml).toContain('>А</span>')
    expect(liveHtml).toMatch(/class="[^"]*\brs-stage\b[^"]*"/)
    expect(liveHtml).not.toMatch(/PostgreSQL|GigaChat-Max|из ТЗ|IndexedDB|серверном пространстве|Живые данные|Демонстрационный тариф|Аудиозапись не приложена/i)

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
    const sandboxHtml = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(SandboxShell)),
    )
    expect(sandboxHtml).toContain('Локальный режим')
    expect(sandboxHtml).toContain('Данные сохраняются только в этом браузере.')
    expect(sandboxHtml).toContain('Перейти в общее пространство')
    expect(sandboxHtml).toContain('Автоматический разбор протокола доступен в общем пространстве команды.')
    expect(sandboxHtml).not.toMatch(/PostgreSQL|GigaChat|IndexedDB|из ТЗ|серверном пространстве/i)
  } finally {
    global.window = prevWindow
    global.location = prevLocation
    global.sessionStorage = prevSessionStorage
  }
})

test('Shell and AgendaScreen Emotion styles include custom controls, tabular numerals, keyframes, and reduced-motion support', () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const prevSessionStorage = global.sessionStorage
  try {
    global.sessionStorage = { getItem: () => 'Анна', setItem: () => {} }
    const loc = {
      pathname: '/agendas',
      search: '',
      hash: '',
      origin: 'https://replica.readmepls.ru',
      hostname: 'replica.readmepls.ru',
    }
    global.window = { location: loc }
    global.location = loc
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    const { default: Shell } = loadTsx('Shell.tsx', { './apiClient': apiStub })
    const html = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(Shell)),
    )
    expect(html).toContain('data-emotion="ri')
    expect(html).toContain('appearance:none')
    expect(html).toContain('tabular-nums')
    expect(html).toContain('prefers-reduced-motion: reduce')
    expect(html).toContain('.rs-skeleton')
    expect(html).toContain('aria-label="Участник (мобильный)"')
    expect(html).toContain('aria-label="Участник"')
    expect(html).not.toContain('<select')
    expect(html).toContain('@keyframes')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
    global.sessionStorage = prevSessionStorage
  }
})

test('Shell respects BroJS feature flags and Redux store state for disabled sections, demoSeed, and toast', () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const prevSessionStorage = global.sessionStorage
  try {
    global.sessionStorage = { getItem: () => 'Олег', setItem: () => {} }

    const agendaLoc = {
      pathname: '/agendas',
      search: '',
      hash: '',
      origin: 'https://replica.readmepls.ru',
      hostname: 'replica.readmepls.ru',
    }
    global.window = { location: agendaLoc }
    global.location = agendaLoc

    const { IntakeEmotionProvider, createIntakeEmotionCache } = loadTsx('theme.tsx')
    const storeMod = loadTsx('store/index.ts')
    const { default: Shell } = loadTsx('Shell.tsx', { './apiClient': apiStub, './store': storeMod })

    const agendaStore = storeMod.createWorkspaceStore({
      actor: 'Олег',
      toast: 'Настройки применены',
      flags: { agenda: false, followup: true, demoSeed: false },
    })
    const agendaHtml = renderToStaticMarkup(
      React.createElement(
        Provider,
        { store: agendaStore },
        React.createElement(
          IntakeEmotionProvider,
          { cache: createIntakeEmotionCache() },
          React.createElement(Shell),
        ),
      ),
    )
    expect(agendaHtml).toContain('Раздел «Повестка» недоступен')
    expect(agendaHtml).not.toContain('стенда')
    expect(agendaHtml).toContain('Перейти ко встречам')
    expect(agendaHtml).not.toContain('aria-label="Повестка"')
    expect(agendaHtml).not.toContain('Загрузить примеры')
    expect(agendaHtml).toContain('Настройки применены')
    expect(agendaHtml).toContain('>О</span>')

    const followupLoc = {
      pathname: '/followup',
      search: '',
      hash: '',
      origin: 'https://replica.readmepls.ru',
      hostname: 'replica.readmepls.ru',
    }
    global.window = { location: followupLoc }
    global.location = followupLoc

    const followupStore = storeMod.createWorkspaceStore({
      flags: { agenda: true, followup: false, demoSeed: true },
    })
    const followupHtml = renderToStaticMarkup(
      React.createElement(
        Provider,
        { store: followupStore },
        React.createElement(
          IntakeEmotionProvider,
          { cache: createIntakeEmotionCache() },
          React.createElement(Shell),
        ),
      ),
    )
    expect(followupHtml).toContain('Раздел «Сводка» недоступен')
    expect(followupHtml).not.toContain('стенда')
    expect(followupHtml).toContain('Перейти ко встречам')
    expect(followupHtml).not.toContain('aria-label="Сводка"')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
    global.sessionStorage = prevSessionStorage
  }
})

test('participantNames deduplicates names case-insensitively', () => {
  const mod = loadTsx('MeetingImportScreen.tsx', { './apiClient': apiStub })
  expect(mod.participantNames('Анна, АННА,  анна , Олег')).toEqual(['Анна', 'Олег'])
})

test('MeetingImportScreen renders agenda backlink on prefilled form, saved meeting, and 402 plan-limit CTA', () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const loc = { pathname: '/meetings', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }
  global.window = { location: loc }
  global.location = loc
  try {
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', { './apiClient': apiStub })

    // 1. Prefilled form from agenda shows agenda banner + backlink button
    const formHtml = renderToStaticMarkup(
      React.createElement(
        IntakeEmotionProvider,
        null,
        React.createElement(MeetingImportScreen, {
          embedded: true,
          shared: true,
          teamMode: true,
          prefill: { agendaId: 'ag-42', title: 'Планёрка по повестке', meetingDate: '2026-12-23', participants: 'Анна' },
          navigate: () => {},
        }),
      ),
    )
    expect(formHtml).toContain('Встреча создаётся по сохранённой повестке')
    expect(formHtml).toContain('Открыть повестку ↗')

    // 2. Saved meeting with agendaId + pendingError (402) renders both agenda link and Настроить тариф button
    const saved = {
      id: 'm-ag',
      revision: 1,
      sourceRevisionId: 'rev-1',
      title: 'Планёрка по повестке',
      meetingDate: '2026-12-23',
      timeZone: 'Europe/Moscow',
      participants: ['Анна'],
      agendaId: 'ag-42',
      createdAt: '2026-12-18T00:00:00Z',
      updatedAt: '2026-12-18T00:00:00Z',
      transcript: {
        schemaVersion: 1,
        normalizerVersion: 1,
        sourceKind: 'text',
        timingOrigin: null,
        original: 'Анна: Обсудим бюджет.',
        words: [],
        segments: [{ id: 'rev-1:s1', ordinal: 0, rawText: 'Анна: Обсудим бюджет.', speakerId: 'Анна', startMs: null, endMs: null }],
      },
    }
    const draft = {
      byId: new Map([['m-ag:', saved]]),
      pendingError: {
        meetingId: 'm-ag',
        text: 'Лимит авторазборов тарифа Free (3 в месяц) исчерпан.',
        planLimit: true,
      },
    }
    const savedHtml = renderToStaticMarkup(
      React.createElement(
        IntakeEmotionProvider,
        null,
        React.createElement(MeetingImportScreen, {
          embedded: true,
          shared: true,
          teamMode: true,
          meetingId: 'm-ag',
          draft,
          navigate: () => {},
        }),
      ),
    )
    expect(savedHtml).toContain('Открыть повестку ↗')
    expect(savedHtml).toContain('Лимит авторазборов тарифа Free (3 в месяц) исчерпан.')
    expect(savedHtml).toContain('Настроить тариф')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
  }
})
