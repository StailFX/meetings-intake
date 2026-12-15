const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const emotionReact = require('@emotion/react')
const replicaUi = require('@replica/ui')
const { Button, ProgressBar } = replicaUi
const { loadTsx } = require('./load-tsx.cjs')

const EXTERNAL_COMPONENTS = new Set([
  ...Object.values(emotionReact),
  ...Object.values(replicaUi),
])

function isLocalComponent(type) {
  return (
    typeof type === 'function' &&
    !EXTERNAL_COMPONENTS.has(type) &&
    !type.__emotion_real &&
    !type.withComponent
  )
}

function createHookRuntime() {
  const slotsByPath = new Map()
  const pendingEffects = []
  let activeSlots = null
  let hookIndex = 0
  let currentRoot = null

  function begin(path) {
    if (!slotsByPath.has(path)) slotsByPath.set(path, [])
    activeSlots = slotsByPath.get(path)
    hookIndex = 0
  }

  const reactStub = {
    ...React,
    useState(init) {
      const idx = hookIndex++
      const slots = activeSlots
      if (!(idx in slots)) slots[idx] = typeof init === 'function' ? init() : init
      return [slots[idx], (next) => { slots[idx] = typeof next === 'function' ? next(slots[idx]) : next }]
    },
    useRef(init) {
      const idx = hookIndex++
      const slots = activeSlots
      if (!(idx in slots)) slots[idx] = { current: init }
      return slots[idx]
    },
    useMemo(factory, deps) {
      const idx = hookIndex++
      const slots = activeSlots
      const prev = slots[idx]
      if (!prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps?.[i]))) {
        slots[idx] = { value: factory(), deps }
      }
      return slots[idx].value
    },
    useCallback(fn, deps) {
      return reactStub.useMemo(() => fn, deps)
    },
    useEffect(fn, deps) {
      const idx = hookIndex++
      const slots = activeSlots
      const prev = slots[idx]
      const changed = !prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps?.[i]))
      if (changed) {
        pendingEffects.push(() => {
          prev?.cleanup?.()
          const cleanup = fn()
          slots[idx] = { deps, cleanup: typeof cleanup === 'function' ? cleanup : undefined }
        })
      }
    },
    useLayoutEffect(fn, deps) {
      return reactStub.useEffect(fn, deps)
    },
  }

  function renderNode(node, path) {
    if (node == null || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') return node
    if (Array.isArray(node)) return node.map((child, i) => renderNode(child, `${path}.${i}`))
    if (!React.isValidElement(node)) return node
    const type = node.type
    if (isLocalComponent(type)) {
      begin(path)
      return renderNode(type(node.props), `${path}>`)
    }
    const children = node.props?.children !== undefined ? renderNode(node.props.children, `${path}.c`) : undefined
    if (children === undefined) return node
    return Array.isArray(children)
      ? React.cloneElement(node, undefined, ...children)
      : React.cloneElement(node, undefined, children)
  }

  function mount(renderFn) {
    currentRoot = renderFn
    let tree = renderNode(currentRoot(), 'root')
    while (pendingEffects.length) pendingEffects.shift()()
    tree = renderNode(currentRoot(), 'root')
    return {
      get tree() { return tree },
      rerender() {
        tree = renderNode(currentRoot(), 'root')
        while (pendingEffects.length) pendingEffects.shift()()
        tree = renderNode(currentRoot(), 'root')
        return tree
      },
      async flush() {
        await new Promise((r) => setTimeout(r, 0))
        await Promise.resolve()
        return this.rerender()
      },
    }
  }

  return { reactStub, mount }
}

function findAll(node, predicate, out = []) {
  if (!node) return out
  if (Array.isArray(node)) { node.forEach((n) => findAll(n, predicate, out)); return out }
  if (React.isValidElement(node)) {
    if (predicate(node)) out.push(node)
    if (node.props?.children) findAll(node.props.children, predicate, out)
  }
  return out
}

function textContent(node) {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textContent).join('')
  if (React.isValidElement(node)) return textContent(node.props?.children)
  return ''
}

const sampleMeeting = {
  id: 'm1',
  revision: 1,
  sourceRevisionId: 'r1',
  title: 'Планёрка',
  meetingDate: '2026-12-14',
  timeZone: 'Europe/Moscow',
  participants: ['Анна', 'Олег'],
  updatedAt: '2026-12-14',
  transcript: {
    original: 'Анна: Смету проверим.',
    words: [],
    segments: [{ id: 'r1:s1', ordinal: 0, rawText: 'Анна: Смету проверим.', speakerId: 'Анна', startMs: null, endMs: null }],
    sourceKind: 'text',
    schemaVersion: 1,
    normalizerVersion: 1,
    timingOrigin: null,
  },
}

test('MeetingImportScreen passes onProgress to protocolHref and renders @replica/ui ProgressBar with Russian stage labels', async () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const loc = { pathname: '/meetings/m1', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }
  global.window = { location: loc }
  global.location = loc
  try {
    const runtime = createHookRuntime()
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    let resolveHref
    let progressCb
    const protocolHrefMock = jest.fn((_meeting, _mode, _shared, _standalone, _apiBase, onProgress) => {
      progressCb = onProgress
      return new Promise((resolve) => { resolveHref = resolve })
    })
    const meetingApiStub = {
      sharedMeetings: { get: async () => sampleMeeting, list: async () => [], save: async () => sampleMeeting },
      localMeetings: { get: async () => sampleMeeting, list: async () => [], save: async () => sampleMeeting },
      protocolLimit: () => undefined,
      protocolHref: protocolHrefMock,
    }
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', {
      react: runtime.reactStub,
      './meetingApi': meetingApiStub,
      './apiClient': { notifyEntity: () => {}, subscribeEntity: () => () => {} },
    })

    const view = runtime.mount(() =>
      React.createElement(MeetingImportScreen, { meetingId: 'm1', shared: true, embedded: true, aiParse: true }),
    )
    await view.flush()

    const startBtn = findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Подготовить черновик протокола')[0]
    expect(startBtn).toBeTruthy()
    const sendPromise = startBtn.props.onClick()
    view.rerender()

    expect(protocolHrefMock).toHaveBeenCalledTimes(1)
    expect(typeof progressCb).toBe('function')

    let bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar).toBeTruthy()
    expect(bar.props.label).toContain('Подготавливаем протокол')

    progressCb({ stage: 'plan', chunks: 2 })
    view.rerender()
    bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar.props.label).toBe('Подготовлено фрагментов: 2…')
    expect(bar.props.value).toBe(15)

    progressCb({ stage: 'chunk_start', chunk: 1, total: 2 })
    view.rerender()
    bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar.props.label).toBe('Разбираем фрагмент 1 из 2…')
    expect(bar.props.value).toBe(20)

    progressCb({ stage: 'chunk_repair', chunk: 1, total: 2 })
    view.rerender()
    bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar.props.label).toBe('Уточняем привязку цитат (фрагмент 1 из 2)…')

    progressCb({ stage: 'chunk_done', chunk: 1, total: 2, completed: 1 })
    view.rerender()
    bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar.props.label).toBe('Готово фрагментов: 1 из 2…')
    expect(bar.props.value).toBe(53)

    // Parallel chunk_start or chunk_repair must never decrease progress percentage
    progressCb({ stage: 'chunk_start', chunk: 2, total: 2 })
    view.rerender()
    bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar.props.value).toBe(53)

    progressCb({ stage: 'finalize', chunks: 2 })
    view.rerender()
    bar = findAll(view.tree, (n) => n.type === ProgressBar)[0]
    expect(bar.props.label).toBe('Сверяем поручения с доской команды…')
    expect(bar.props.value).toBe(90)

    const barHtml = renderToStaticMarkup(React.createElement(IntakeEmotionProvider, null, bar))
    expect(barHtml).toContain('role="progressbar"')
    expect(barHtml).toContain('90%')
    expect(barHtml).not.toContain('<progress')

    resolveHref('/protocols/run-sse-1')
    await sendPromise
    await view.flush()

    expect(findAll(view.tree, (n) => n.type === ProgressBar)).toHaveLength(0)
    expect(findAll(view.tree, (n) => n.type === 'a' && textContent(n) === 'Открыть протокол')[0].props.href).toBe('/protocols/run-sse-1')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
  }
})

test('MeetingImportScreen handles single-chunk labels and clears ProgressBar on stream error', async () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const loc = { pathname: '/meetings/m1', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }
  global.window = { location: loc }
  global.location = loc
  try {
    const runtime = createHookRuntime()
    let rejectHref
    let progressCb
    const protocolHrefMock = jest.fn((_m, _mode, _shared, _st, _api, onProgress) => {
      progressCb = onProgress
      return new Promise((_resolve, reject) => { rejectHref = reject })
    })
    const meetingApiStub = {
      sharedMeetings: { get: async () => sampleMeeting, list: async () => [], save: async () => sampleMeeting },
      localMeetings: { get: async () => sampleMeeting, list: async () => [], save: async () => sampleMeeting },
      protocolLimit: () => undefined,
      protocolHref: protocolHrefMock,
    }
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', {
      react: runtime.reactStub,
      './meetingApi': meetingApiStub,
      './apiClient': { notifyEntity: () => {}, subscribeEntity: () => () => {} },
    })

    const view = runtime.mount(() =>
      React.createElement(MeetingImportScreen, { meetingId: 'm1', shared: true, embedded: true, aiParse: true }),
    )
    await view.flush()

    const startBtn = findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Подготовить черновик протокола')[0]
    const sendPromise = startBtn.props.onClick()
    view.rerender()

    progressCb({ stage: 'chunk_start', chunk: 1, total: 1 })
    view.rerender()
    expect(findAll(view.tree, (n) => n.type === ProgressBar)[0].props.label).toBe('Ищем поручения, решения и вопросы…')

    rejectHref(new Error('Поток обработки прервался'))
    await sendPromise
    await view.flush()

    expect(findAll(view.tree, (n) => n.type === ProgressBar)).toHaveLength(0)
    expect(textContent(view.tree)).toContain('Поток обработки прервался')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
  }
})

test('MeetingDetail localizes Europe/Moscow timezone and MeetingForm syncs initialSource change', async () => {
  const prevWindow = global.window
  const prevLocation = global.location
  const loc = { pathname: '/meetings/m1', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }
  global.window = { location: loc }
  global.location = loc
  try {
    const runtimeDetail = createHookRuntime()
    const meetingApiStub = {
      sharedMeetings: { get: async () => sampleMeeting, list: async () => [], save: async () => sampleMeeting },
      localMeetings: { get: async () => sampleMeeting, list: async () => [], save: async () => sampleMeeting },
      protocolLimit: () => undefined,
      protocolHref: jest.fn(),
    }
    const { default: MeetingImportScreen } = loadTsx('MeetingImportScreen.tsx', {
      react: runtimeDetail.reactStub,
      './meetingApi': meetingApiStub,
      './apiClient': { notifyEntity: () => {}, subscribeEntity: () => () => {} },
    })

    const detailView = runtimeDetail.mount(() =>
      React.createElement(MeetingImportScreen, { meetingId: 'm1', shared: true, embedded: true, aiParse: true }),
    )
    await detailView.flush()
    const detailText = textContent(detailView.tree)
    expect(detailText).toContain('Москва')
    expect(detailText).not.toContain('Europe/Moscow')

    const runtimeIndex = createHookRuntime()
    const { default: MeetingIndexScreen } = loadTsx('MeetingImportScreen.tsx', {
      react: runtimeIndex.reactStub,
      './meetingApi': meetingApiStub,
      './apiClient': { notifyEntity: () => {}, subscribeEntity: () => () => {} },
    })
    let currentSource = undefined
    const indexView = runtimeIndex.mount(() =>
      React.createElement(MeetingIndexScreen, { shared: true, embedded: true, initialSource: currentSource }),
    )
    await indexView.flush()
    const tabsBefore = findAll(indexView.tree, (n) => n.type === replicaUi.Tabs)[0]
    expect(tabsBefore.props.value).toBe('text')

    currentSource = 'audio'
    indexView.rerender()
    await indexView.flush()
    const tabsAfter = findAll(indexView.tree, (n) => n.type === replicaUi.Tabs)[0]
    expect(tabsAfter.props.value).toBe('audio')
  } finally {
    global.window = prevWindow
    global.location = prevLocation
  }
})
