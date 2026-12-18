const React = require('react')
const { Provider } = require('react-redux')
const { renderToStaticMarkup } = require('react-dom/server')
const emotionReact = require('@emotion/react')
const replicaUi = require('@replica/ui')
const { Button, ProgressBar, TextField } = replicaUi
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
      if (!(idx in slots)) {
        slots[idx] = typeof init === 'function' ? init() : init
      }
      const setState = (next) => {
        slots[idx] = typeof next === 'function' ? next(slots[idx]) : next
      }
      return [slots[idx], setState]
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
    if (node == null || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
      return node
    }
    if (Array.isArray(node)) {
      return node.map((child, i) => renderNode(child, `${path}.${i}`))
    }
    if (!React.isValidElement(node)) return node
    const type = node.type
    if (isLocalComponent(type)) {
      begin(path)
      const out = type(node.props)
      return renderNode(out, `${path}>`)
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
    while (pendingEffects.length) {
      const eff = pendingEffects.shift()
      eff()
    }
    tree = renderNode(currentRoot(), 'root')
    return {
      get tree() {
        return tree
      },
      rerender() {
        tree = renderNode(currentRoot(), 'root')
        while (pendingEffects.length) {
          const eff = pendingEffects.shift()
          eff()
        }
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
  if (Array.isArray(node)) {
    node.forEach((n) => findAll(n, predicate, out))
    return out
  }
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

function withLocation(loc, fn) {
  const prev = { window: global.window, location: global.location, sessionStorage: global.sessionStorage }
  global.window = { location: loc }
  global.location = loc
  global.sessionStorage = { getItem: () => null, setItem: () => {} }
  try {
    return fn()
  } finally {
    global.window = prev.window
    global.location = prev.location
    global.sessionStorage = prev.sessionStorage
  }
}

async function withLocationAsync(loc, fn) {
  const prev = { window: global.window, location: global.location, sessionStorage: global.sessionStorage }
  global.window = { location: loc }
  global.location = loc
  global.sessionStorage = { getItem: () => null, setItem: () => {} }
  try {
    return await fn()
  } finally {
    global.window = prev.window
    global.location = prev.location
    global.sessionStorage = prev.sessionStorage
  }
}

const pathLoc = { pathname: '/agendas/new', search: '', hash: '', origin: 'https://replica.readmepls.ru', hostname: 'replica.readmepls.ru' }

test('Shell forwards flags.aiParse as host.aiParseEnabled to AgendaScreen', () => {
  withLocation(pathLoc, () => {
    const received = []
    const storeMod = loadTsx('store/index.ts')
    const { IntakeEmotionProvider, createIntakeEmotionCache } = loadTsx('theme.tsx')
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
    const { default: Shell } = loadTsx('Shell.tsx', {
      './apiClient': apiStub,
      './store': storeMod,
      './AgendaScreen': {
        __esModule: true,
        default: (props) => {
          received.push(props)
          return React.createElement('div', null, 'agenda-mock')
        },
      },
    })
    for (const flag of [true, false]) {
      const store = storeMod.createWorkspaceStore({ flags: { agenda: true, aiParse: flag } })
      renderToStaticMarkup(
        React.createElement(
          Provider,
          { store },
          React.createElement(IntakeEmotionProvider, { cache: createIntakeEmotionCache() }, React.createElement(Shell)),
        ),
      )
    }
    expect(received.map((p) => p.host?.aiParseEnabled)).toEqual([true, false])
  })
})

test('AgendaScreen renders «Собрать черновик повестки» button using @replica/ui', () => {
  withLocation(pathLoc, () => {
    const { IntakeEmotionProvider } = loadTsx('theme.tsx')
    const { default: AgendaScreen } = loadTsx('AgendaScreen.tsx')
    const html = renderToStaticMarkup(
      React.createElement(IntakeEmotionProvider, null, React.createElement(AgendaScreen, { id: 'new', host: { embedded: true } })),
    )
    expect(html).toContain('Собрать черновик повестки')
  })
})

test('AgendaScreen suggests draft topics, keeps existing title/items, strips transient reasons on save, and never auto-saves', () => withLocationAsync(pathLoc, async () => {
  const prevCrypto = global.crypto
  let seq = 0
  global.crypto = { randomUUID: () => `id-${++seq}` }
  try {
    const runtime = createHookRuntime()
    const { default: AgendaScreen } = loadTsx('AgendaScreen.tsx', { react: runtime.reactStub })
    const suggestAgenda = jest.fn().mockResolvedValue({
      title: 'Синхронизация команды',
      items: [
        { title: 'Отправить смету', lead: 'Анна', minutes: 10, ref: { kind: 'task', id: 't1', meetingId: 'm1' }, reason: 'Просроченное поручение.' },
        { title: 'Открытый вопрос', lead: '', minutes: 5, ref: { kind: 'question', id: 'q1', meetingId: 'm1' }, reason: 'Вопрос без решения.' },
      ],
      mode: 'live',
    })
    const saveAgenda = jest.fn(async (draft) => ({ ...draft, revision: 1 }))
    const services = {
      listAgendas: async () => [],
      getAgenda: async () => undefined,
      saveAgenda,
      listMeetings: async () => [{ id: 'm1', title: 'Встреча 1' }],
      listTasks: async () => [],
      listQuestions: async () => [],
      suggestAgenda,
    }
    const view = runtime.mount(() =>
      React.createElement(AgendaScreen, { id: 'new', host: { embedded: true, aiParseEnabled: true, services } }),
    )
    await view.flush()

    const suggestBtn = () => findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Собрать черновик повестки')[0]
    expect(suggestBtn()).toBeTruthy()
    await suggestBtn().props.onClick()
    await view.flush()

    expect(suggestAgenda).toHaveBeenCalledTimes(1)
    expect(suggestAgenda.mock.calls[0][0]).toMatchObject({
      budgetMinutes: 20,
      mode: 'live',
      excludeRefs: [],
    })
    expect(saveAgenda).not.toHaveBeenCalled()

    const titleField = findAll(view.tree, (n) => n.type === TextField && n.props.label === 'Название')[0]
    expect(titleField.props.value).toBe('Синхронизация команды')
    expect(findAll(view.tree, (n) => n.props?.className === 'ra-topic')).toHaveLength(2)
    expect(textContent(view.tree)).toContain('Просроченное поручение.')
    expect(textContent(view.tree)).toContain('Черновик повестки предложен')

    // Preserves non-blank title, sends excludeRefs + remaining budget, deduplicates refs
    titleField.props.onValueChange('Моя повестка')
    view.rerender()
    suggestAgenda.mockResolvedValueOnce({
      title: 'Другое название',
      items: [
        { title: 'Дубль', lead: 'Анна', minutes: 3, ref: { kind: 'task', id: 't1', meetingId: 'm1' }, reason: 'Повтор.' },
        { title: 'Итоги', lead: 'Олег', minutes: 5, ref: null, reason: 'Синхронизация.' },
      ],
      mode: 'fallback',
      fallbackReason: 'Черновик повестки собран по приоритетам команды.',
    })
    await suggestBtn().props.onClick()
    await view.flush()

    expect(suggestAgenda.mock.calls[1][0]).toMatchObject({
      budgetMinutes: 5,
      title: 'Моя повестка',
      excludeRefs: [
        { kind: 'task', id: 't1', meetingId: 'm1' },
        { kind: 'question', id: 'q1', meetingId: 'm1' },
      ],
    })
    expect(findAll(view.tree, (n) => n.type === TextField && n.props.label === 'Название')[0].props.value).toBe('Моя повестка')
    expect(findAll(view.tree, (n) => n.props?.className === 'ra-topic')).toHaveLength(3)
    expect(textContent(view.tree)).toContain('Черновик повестки собран по приоритетам команды.')

    // Remaining < 5 skips server call and shows inline hint without overflowing
    await suggestBtn().props.onClick()
    await view.flush()
    expect(suggestAgenda).toHaveBeenCalledTimes(2)
    expect(findAll(view.tree, (n) => n.props?.className === 'ra-topic')).toHaveLength(3)
    expect(textContent(view.tree)).toContain('меньше 5 минут')

    // Explicit save strips transient reason from persisted Agenda JSON
    const form = findAll(view.tree, (n) => n.type === 'form')[0]
    await form.props.onSubmit({ preventDefault() {} })
    await view.flush()
    expect(saveAgenda).toHaveBeenCalledTimes(1)
    const savedDraft = saveAgenda.mock.calls[0][0]
    expect(savedDraft.items.every((item) => !('reason' in item))).toBe(true)
    expect(textContent(view.tree)).not.toContain('Просроченное поручение.')
  } finally {
    global.crypto = prevCrypto
  }
}))

test('AgendaScreen passes mode=manual when aiParseEnabled=false and shows manual status notice', () => withLocationAsync(pathLoc, async () => {
  const prevCrypto = global.crypto
  let seq = 0
  global.crypto = { randomUUID: () => `id-${++seq}` }
  try {
    const runtime = createHookRuntime()
    const { default: AgendaScreen } = loadTsx('AgendaScreen.tsx', { react: runtime.reactStub })
    const suggestAgenda = jest.fn().mockResolvedValue({
      title: 'Планёрка',
      items: [{ title: 'Задача', lead: 'Олег', minutes: 10, ref: null, reason: 'Открытая задача.' }],
      mode: 'manual',
    })
    const services = {
      listAgendas: async () => [],
      getAgenda: async () => undefined,
      saveAgenda: async (d) => ({ ...d, revision: 1 }),
      listMeetings: async () => [],
      listTasks: async () => [],
      listQuestions: async () => [],
      suggestAgenda,
    }
    const view = runtime.mount(() =>
      React.createElement(AgendaScreen, { id: 'new', host: { embedded: true, aiParseEnabled: false, services } }),
    )
    await view.flush()
    const btn = findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Собрать черновик повестки')[0]
    await btn.props.onClick()
    await view.flush()
    expect(suggestAgenda.mock.calls[0][0].mode).toBe('manual')
    expect(textContent(view.tree)).toContain('авторазбор отключён')
  } finally {
    global.crypto = prevCrypto
  }
}))

test('AgendaScreen handles suggestAgenda failure without losing existing topics and clamps large budgets to 480', () => withLocationAsync(pathLoc, async () => {
  const prevCrypto = global.crypto
  let seq = 0
  global.crypto = { randomUUID: () => `id-${++seq}` }
  try {
    const runtime = createHookRuntime()
    const { default: AgendaScreen } = loadTsx('AgendaScreen.tsx', { react: runtime.reactStub })
    const suggestAgenda = jest.fn().mockRejectedValueOnce(new Error('Сервис временно перегружен'))
    const services = {
      listAgendas: async () => [],
      getAgenda: async () => undefined,
      saveAgenda: async (d) => ({ ...d, revision: 1 }),
      listMeetings: async () => [],
      listTasks: async () => [],
      listQuestions: async () => [],
      suggestAgenda,
    }
    const view = runtime.mount(() =>
      React.createElement(AgendaScreen, { id: 'new', host: { embedded: true, aiParseEnabled: true, services } }),
    )
    await view.flush()

    const addManualBtn = findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Добавить свою тему')[0]
    addManualBtn.props.onClick()
    view.rerender()
    expect(findAll(view.tree, (n) => n.props?.className === 'ra-topic')).toHaveLength(1)

    const budgetField = findAll(view.tree, (n) => n.type === TextField && n.props.label === 'Бюджет, мин')[0]
    budgetField.props.onValueChange('600')
    view.rerender()

    const suggestBtn = () => findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Собрать черновик повестки')[0]
    await suggestBtn().props.onClick()
    await view.flush()

    expect(suggestAgenda.mock.calls[0][0].budgetMinutes).toBe(480)
    expect(findAll(view.tree, (n) => n.props?.className === 'ra-topic')).toHaveLength(1)
    expect(textContent(view.tree)).toContain('Сервис временно перегружен')
  } finally {
    global.crypto = prevCrypto
  }
}))

test('AgendaScreen prefills taskId, starts meeting from saved agenda, and archives via patchAgenda', () => withLocationAsync(pathLoc, async () => {
  const prevCrypto = global.crypto
  const prevHistory = global.history
  let seq = 0
  global.crypto = { randomUUID: () => `id-${++seq}` }
  global.history = { replaceState: jest.fn() }
  try {
    const runtime = createHookRuntime()
    const { default: AgendaScreen } = loadTsx('AgendaScreen.tsx', { react: runtime.reactStub })
    const navigate = jest.fn()
    const patchAgenda = jest.fn(async (_id, patch) => ({
      id: 'id-1',
      teamId: 'demo',
      revision: 2,
      title: 'Синхронизация команды',
      date: '2026-12-23',
      budgetMinutes: '20',
      archived: Boolean(patch.archived),
      items: [{ id: 'id-2', title: 'Подготовить смету', lead: 'Анна', minutes: '5', ref: { kind: 'task', id: 't-over', meetingId: 'm1' } }],
    }))
    const services = {
      listAgendas: async () => [],
      getAgenda: async () => undefined,
      saveAgenda: jest.fn(async (draft) => ({ ...draft, revision: 1 })),
      patchAgenda,
      deleteAgenda: jest.fn(async () => {}),
      listMeetings: async () => [{ id: 'm1', title: 'Встреча 1' }],
      listTasks: async () => [
        { id: 't-over', meetingId: 'm1', title: 'Подготовить смету', assignee: 'Анна', status: 'todo' },
      ],
      listQuestions: async () => [],
    }
    const view = runtime.mount(() =>
      React.createElement(AgendaScreen, {
        id: 'new',
        host: { embedded: true, taskId: 't-over', navigate, services },
      }),
    )
    await view.flush()

    // Task topic auto-added from taskId
    expect(findAll(view.tree, (n) => n.props?.className === 'ra-topic')).toHaveLength(1)
    expect(textContent(view.tree)).toContain('поручение')

    // Set title & date and save
    const titleField = findAll(view.tree, (n) => n.type === TextField && n.props.label === 'Название')[0]
    titleField.props.onValueChange('Синхронизация команды')
    view.rerender()
    const form = findAll(view.tree, (n) => n.type === 'form')[0]
    await form.props.onSubmit({ preventDefault() {} })
    await view.flush()

    // Start meeting from saved agenda navigates to /meetings with prefill params
    const startBtn = findAll(view.tree, (n) => n.type === Button && textContent(n) === 'Провести встречу по повестке')[0]
    expect(startBtn).toBeTruthy()
    startBtn.props.onClick()
    expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/^\/meetings\?agendaId=id-1&title=.*&participants=/))

    // Archive button calls patchAgenda
    const archiveBtn = findAll(view.tree, (n) => n.type === Button && textContent(n) === 'В архив')[0]
    expect(archiveBtn).toBeTruthy()
    await archiveBtn.props.onClick()
    await view.flush()
    expect(patchAgenda).toHaveBeenCalledWith('id-1', { archived: true })
    expect(textContent(view.tree)).toContain('Повестка перенесена в архив.')
  } finally {
    global.crypto = prevCrypto
    global.history = prevHistory
  }
}))
