/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RemoteSlot, createRemoteWarmCache, resolveRemoteUrl } from '../src/RemoteSlot'

const board = { url: '/board/v1/index.js', title: 'Доска', context: {}, mountKey: 'board' }
const load = jest.fn()
const evict = jest.fn()
beforeEach(() => {
  load.mockReset()
  Object.assign(window, { matchMedia: () => ({ matches: true }) })
  window.System = { import: load, delete: evict }
})
afterEach(() => { delete window.System })

function remote(text: string) {
  const unmount = jest.fn()
  const mount = jest.fn((outlet: HTMLElement, _context: { signal: AbortSignal }) => {
    outlet.textContent = text
    return { unmount }
  })
  return { contractVersion: 1, mount, unmount }
}

test.each(['503', 'incompatible contract'])('only the failed section reloads after %s', async reason => {
  const protocol = remote('Протокол открыт')
  const recovered = remote('Доска открыта')
  const unavailable = reason === '503' ? () => Promise.reject(new Error(reason)) : () => ({ contractVersion: 2 })
  let failed = false
  load.mockImplementation((url: string) => {
    if (url.endsWith('/protocol.js')) return protocol
    if (failed) return recovered
    failed = true
    return unavailable()
  })
  render(<>
    <RemoteSlot {...board} />
    <RemoteSlot url="/protocol.js" title="Протокол" mountKey="protocol" context={{}} />
  </>)
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toMatch(reason === '503' ? /503/ : /несовместим/)
  expect(evict).toHaveBeenCalledWith(new URL(board.url, location.origin).href)
  const sibling = await screen.findByText('Протокол открыт')
  fireEvent.click(screen.getByRole('button', { name: /повторить загрузку/i }))
  expect(await screen.findByText('Доска открыта')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.getByText('Протокол открыт')).toBe(sibling)
  expect(protocol.unmount).not.toHaveBeenCalled()
  expect(protocol.mount).toHaveBeenCalledTimes(1)
})

test('switching routes cancels the previous mount and releases its late handle', async () => {
  const dispose = jest.fn()
  let finish!: () => void
  const pending = new Promise<void>(resolve => { finish = resolve })
  const mount = jest.fn(async (_outlet: HTMLElement, { signal }: { signal: AbortSignal }) => {
    await pending
    return { unmount: () => dispose(signal.aborted) }
  })
  load.mockResolvedValueOnce({ contractVersion: 1, mount }).mockResolvedValueOnce(remote('Новая встреча'))
  const view = render(<RemoteSlot {...board} />)
  await waitFor(() => expect(mount).toHaveBeenCalled())
  view.rerender(<RemoteSlot {...board} mountKey="new" />)
  await screen.findByText('Новая встреча')
  await act(async () => { finish() })
  expect(dispose).toHaveBeenCalledWith(true)
  expect(screen.getByText('Новая встреча')).toBeTruthy()
})

test('returning to a cached board reuses it until the workspace is disposed', async () => {
  const cache = createRemoteWarmCache()
  const module = remote('В работе')
  load.mockResolvedValue(module)
  const pane = <RemoteSlot {...board} warmCache={cache} cacheSlot="board" />
  const first = render(pane)
  await screen.findByText('В работе')
  first.unmount()
  const second = render(pane)
  await screen.findByText('В работе')
  expect(module.mount).toHaveBeenCalledTimes(1)
  second.unmount()
  expect(module.unmount).not.toHaveBeenCalled()
  cache.dispose()
  expect(module.mount.mock.calls[0][1].signal.aborted).toBe(true)
  expect(module.unmount).toHaveBeenCalledTimes(1)
})

test.each(['import', 'mount', 'empty'])('bounds a stalled %s and isolates the retry', async stage => {
  jest.useFakeTimers()
  const cache = createRemoteWarmCache()
  try {
    let finish!: () => void
    const pending = new Promise<void>(resolve => { finish = resolve })
    const stale = remote('Старая доска')
    const recovered = remote('Новая доска')
    const mount = jest.fn(async (_outlet: HTMLElement, _context: { signal: AbortSignal }) => {
      if (stage === 'mount') await pending
      return { unmount: stale.unmount }
    })
    load.mockResolvedValueOnce(stage === 'import' ? pending.then(() => stale) : { contractVersion: 1, mount })
      .mockResolvedValueOnce(recovered)
    const pane = <RemoteSlot {...board} warmCache={cache} cacheSlot="board" />
    const view = render(pane)
    await act(() => jest.advanceTimersByTimeAsync(10000))
    expect(screen.getByRole('alert').textContent).toContain(board.title)
    if (stage !== 'import') expect(mount.mock.calls[0][1].signal.aborted).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: /повторить/i }))
    await act(async () => { finish() })
    expect(screen.getByText('Новая доска')).toBeTruthy()
    expect(load.mock.calls[1][0]).not.toBe(load.mock.calls[0][0])
    expect(stale.mount).not.toHaveBeenCalled()
    expect(stale.unmount).toHaveBeenCalledTimes(stage === 'import' ? 0 : 1)
    view.unmount()
    render(pane)
    expect(screen.getByText('Новая доска')).toBeTruthy()
    expect(recovered.mount).toHaveBeenCalledTimes(1)
  } finally {
    cache.dispose()
    jest.useRealTimers()
  }
})

test('one synchronous unmount failure cannot strand its outlet or another cached section', async () => {
  const cache = createRemoteWarmCache()
  const broken = remote('Доска открыта')
  broken.unmount.mockImplementation(() => { throw new Error('partial teardown') })
  const other = remote('Сводка открыта')
  load.mockResolvedValueOnce(broken).mockResolvedValueOnce(other)
  render(<>
    <RemoteSlot {...board} warmCache={cache} cacheSlot="board" />
    <RemoteSlot {...board} warmCache={cache} cacheSlot="followup" />
  </>)
  await screen.findByText('Сводка открыта')
  cache.dispose()
  expect(screen.queryByText('Доска открыта')).toBeNull()
  expect(screen.queryByText('Сводка открыта')).toBeNull()
  expect(other.unmount).toHaveBeenCalledTimes(1)
})

test('detached or disposed warm remote cannot invoke navigate or onChanged (Cross-MFE P0)', async () => {
  const cache = createRemoteWarmCache()
  const navigate = jest.fn()
  const onChanged = jest.fn()
  let captured!: { navigate: (p: string) => void; onChanged: (e: string) => void }

  const mod = {
    contractVersion: 1 as const,
    mount: jest.fn((outlet: HTMLElement, ctx: { navigate: (p: string) => void; onChanged: (e: string) => void }) => {
      captured = ctx
      outlet.textContent = 'Протокол'
      return { unmount: jest.fn() }
    }),
  }
  load.mockResolvedValue(mod)

  const pane = (
    <RemoteSlot
      url="/protocol/v1/index.js"
      title="Протокол"
      mountKey="protocol:1"
      warmCache={cache}
      cacheSlot="protocol"
      context={{ navigate, onChanged }}
    />
  )
  const first = render(pane)
  await screen.findByText('Протокол')

  // While attached, navigate and onChanged work
  captured.navigate('/board')
  captured.onChanged('task')
  expect(navigate).toHaveBeenCalledTimes(1)
  expect(onChanged).toHaveBeenCalledTimes(1)

  // Once detached (slot hidden in warm cache), background calls are blocked
  first.unmount()
  captured.navigate('/hijack-while-detached')
  captured.onChanged('run')
  expect(navigate).toHaveBeenCalledTimes(1)
  expect(onChanged).toHaveBeenCalledTimes(1)

  // Re-attaching restores callback delivery
  const second = render(pane)
  await screen.findByText('Протокол')
  captured.navigate('/followup')
  expect(navigate).toHaveBeenCalledTimes(2)

  // After disposal, callbacks are permanently cleared and blocked
  cache.dispose()
  second.unmount()
  captured.navigate('/hijack-after-dispose')
  captured.onChanged('agenda')
  expect(navigate).toHaveBeenCalledTimes(2)
  expect(onChanged).toHaveBeenCalledTimes(1)
})

test('retryToken resets when signature changes so warm cache stays active on subsequent routes', async () => {
  const cache = createRemoteWarmCache()
  const recovered = remote('Маршрут 1 восстановлен')
  const secondRoute = remote('Маршрут 2')
  let attempts = 0
  load.mockImplementation((url: string) => {
    attempts++
    if (attempts === 1) return Promise.reject(new Error('temporary 503'))
    if (url.includes('/route-1/')) return recovered
    return secondRoute
  })

  const view = render(
    <RemoteSlot
      url="/route-1/index.js"
      title="Доска"
      mountKey="board:route-1"
      warmCache={cache}
      cacheSlot="board"
      context={{}}
    />,
  )
  await screen.findByRole('alert')
  fireEvent.click(screen.getByRole('button', { name: /повторить загрузку/i }))
  await screen.findByText('Маршрут 1 восстановлен')

  // Navigate to a different signature -> retryToken must reset to 0 (no ?retry= query)
  view.rerender(
    <RemoteSlot
      url="/route-2/index.js"
      title="Доска"
      mountKey="board:route-2"
      warmCache={cache}
      cacheSlot="board"
      context={{}}
    />,
  )
  await screen.findByText('Маршрут 2')
  const route2Url = load.mock.calls[load.mock.calls.length - 1][0] as string
  expect(route2Url).not.toContain('retry=')

  // Unmounting and remounting route-2 hits the warm cache without re-mounting!
  view.unmount()
  render(
    <RemoteSlot
      url="/route-2/index.js"
      title="Доска"
      mountKey="board:route-2"
      warmCache={cache}
      cacheSlot="board"
      context={{}}
    />,
  )
  expect(screen.getByText('Маршрут 2')).toBeTruthy()
  expect(secondRoute.mount).toHaveBeenCalledTimes(1)
  cache.dispose()
})

test('resolveRemoteUrl adds cache-busting build param for develop builds on any trusted HTTPS CDN (P0-3)', () => {
  const customDevelop = resolveRemoteUrl('https://cdn.company.example/meetings-board/develop/index.js')
  expect(new URL(customDevelop).searchParams.get('build')).toBeTruthy()

  const customDevelopRetry = resolveRemoteUrl('https://cdn.company.example/meetings-followup/develop/index.js', 2)
  expect(new URL(customDevelopRetry).searchParams.get('build')).toMatch(/\.2$/)

  const pinned = resolveRemoteUrl('https://cdn.company.example/meetings-board/v1.3.0/index.js')
  expect(new URL(pinned).searchParams.has('build')).toBe(false)

  const insecure = resolveRemoteUrl('http://cdn.company.example/meetings-board/develop/index.js')
  expect(new URL(insecure).searchParams.has('build')).toBe(false)
})

test('MutationObserver reveals remote when aria-busy clears and getTask readCache evicts oldest entries beyond 30', async () => {
  const cache = createRemoteWarmCache()
  const getTask = jest.fn(async (id: string) => ({ id }))
  let servicesRef!: { getTask: (id: string) => Promise<{ id: string }> }
  let statusEl!: HTMLDivElement

  load.mockResolvedValue({
    contractVersion: 1,
    mount(outlet: HTMLElement, ctx: { services: { getTask: (id: string) => Promise<{ id: string }> } }) {
      servicesRef = ctx.services
      statusEl = document.createElement('div')
      statusEl.setAttribute('role', 'status')
      statusEl.setAttribute('aria-busy', 'true')
      statusEl.textContent = 'Контент готов'
      outlet.appendChild(statusEl)
      return { unmount: jest.fn() }
    },
  })

  const view = render(
    <RemoteSlot
      {...board}
      warmCache={cache}
      cacheSlot="board"
      context={{ services: { getTask } }}
    />,
  )
  await waitFor(() => expect(statusEl).toBeTruthy())
  expect(view.container.querySelector('.rs-remote-outlet')?.getAttribute('data-pending')).toBe('true')

  act(() => {
    statusEl.removeAttribute('aria-busy')
    statusEl.removeAttribute('role')
  })
  await waitFor(() =>
    expect(view.container.querySelector('.rs-remote-outlet')?.getAttribute('data-pending')).toBeNull(),
  )

  // Populate 35 distinct getTask calls -> bounded to 30 most recent entries.
  for (let i = 0; i < 35; i++) {
    await servicesRef.getTask(`task-${i}`)
  }
  expect(getTask).toHaveBeenCalledTimes(35)

  // Detach the warm-cached slot (inactive tab): recent task-34 is served from readCache,
  // while evicted oldest task-0 misses cache and refetches from the underlying service.
  view.unmount()
  const hit = await servicesRef.getTask('task-34')
  expect(hit).toEqual({ id: 'task-34' })
  expect(getTask).toHaveBeenCalledTimes(35)

  const evicted = await servicesRef.getTask('task-0')
  expect(evicted).toEqual({ id: 'task-0' })
  expect(getTask).toHaveBeenCalledTimes(36)
  cache.dispose()
})
