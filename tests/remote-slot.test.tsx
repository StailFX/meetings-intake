/** @jest-environment jsdom */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RemoteSlot, createRemoteWarmCache } from '../src/RemoteSlot'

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
