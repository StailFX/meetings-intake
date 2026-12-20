/** @jest-environment jsdom */
import { act } from '@testing-library/react'
import * as runtime from '../src/releaseRuntime'

jest.mock('../src/Screen', () => () => null)
import { mount, mountHosted, unmount } from '../src/entry'

const load = jest.fn()
const outlet = document.createElement('div')
beforeEach(() => {
  load.mockReset().mockResolvedValue({})
  window.System = { import: load }
})
afterEach(() => {
  act(() => unmount())
  delete window.System
})

test('hosted releases use the host pin without a second Fire request, even with a query override', async () => {
  history.replaceState(null, '', '/les?boardVersion=v2#/board')
  const board = '/modules/board/v1/index.js'
  await act(() => mountHosted(outlet, { moduleUrls: { board }, apiBaseUrl: '/host/api' }))
  expect(runtime.configuredModuleUrls.board).toBe(board)
  expect(runtime.getEffectiveApiBaseUrl()).toBe('/host/api')
  expect(load).not.toHaveBeenCalled()
})

test('a delayed standalone configuration cannot replace a newer hosted workspace', async () => {
  history.replaceState(null, '', '/?sandbox=1')
  let resolve!: (value: object) => void
  load.mockReturnValueOnce(new Promise(done => { resolve = done }))
  const old = mount(() => <div>old</div>, outlet)
  expect(load).toHaveBeenCalled()
  const board = '/modules/board/v3/index.js'
  await act(() => mountHosted(outlet, { moduleUrls: { board } }))
  await act(async () => { resolve({}); await old })
  expect(outlet.textContent).not.toContain('old')
  expect(runtime.configuredModuleUrls.board).toBe(board)
})
