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

test('host settings reach the current workspace and reset on remount', async () => {
  const appConfig = { workspaceName: 'Квартал', defaultProvider: 'deterministic' as const }
  await act(() => mountHosted(outlet, { featureFlags: { landing: false }, appConfig }))
  expect(runtime.getEffectiveFeatureFlags().landing).toBe(false)
  expect(runtime.configuredApp).toEqual(appConfig)
  await act(() => mountHosted(outlet, {}))
  expect(runtime.getEffectiveFeatureFlags().landing).toBe(true)
  expect(runtime.configuredApp).toEqual({})
  expect(load).not.toHaveBeenCalled()
})

test('hosted releases use the host pin without a second Fire request, even with a query override', async () => {
  history.replaceState(null, '', '/les?boardVersion=v2#/board')
  const moduleUrls = {
    protocol: '/modules/protocol/v1/index.js',
    board: '/modules/board/v1/index.js',
    followup: '/modules/followup/v1/index.js',
  }
  await act(() => mountHosted(outlet, { moduleUrls, apiBaseUrl: '/host/api' }))
  expect(runtime.configuredModuleUrls).toEqual(moduleUrls)
  expect(runtime.getEffectiveApiBaseUrl()).toBe('/host/api')
  expect(load).not.toHaveBeenCalled()
})

test.each(['1', 'true'])('hosted sandbox=%s keeps the Les pins and resets on a normal visit', async value => {
  const board = 'https://static.brojs.ru/meetings-board/v1/index.js'
  history.replaceState(null, '', `/les?sandbox=${value}&boardVersion=bad#/board`)
  await act(() => mountHosted(outlet, { moduleUrls: { board } }))
  expect(runtime.sandbox).toBe(true)
  expect(runtime.configuredModuleUrls.board).toBe(board)
  history.replaceState(null, '', '/les#/board')
  await act(() => mountHosted(outlet, { moduleUrls: { board } }))
  expect(runtime.sandbox).toBe(false)
  expect(runtime.configuredModuleUrls.board).toBe(board)
  expect(load).not.toHaveBeenCalled()
})

test('sandbox ignores version overrides from the URL, global settings and old Intake flags', async () => {
  history.replaceState(null, '', '/?sandbox=1&boardVersion=query-v2')
  load.mockResolvedValue({
    getConfigValue: () => 'https://static.brojs.ru/meetings-protocol/v8/index.js',
    getFeatures: () => ({ protocolVersion: 'v8' }),
  })
  Object.assign(window, { __brojs__: { features: { 'meetings-intake': { followupVersion: 'v7' } } } })
  try {
    await act(() => mount(() => <div>standalone</div>, outlet))
    expect(outlet.textContent).toContain('standalone')
    for (const app of ['board', 'protocol', 'followup'] as const) {
      expect(runtime.configuredModuleUrls[app]).toBe(`https://static.brojs.ru/meetings-${app}/develop/index.js`)
    }
  } finally {
    Reflect.deleteProperty(window, '__brojs__')
  }
})

test('host cannot accidentally connect a protocol bundle as a board', async () => {
  const board = 'https://static.brojs.ru/meetings-protocol/v1/index.js'
  await act(() => mountHosted(outlet, { moduleUrls: { board } }))
  expect(runtime.configuredModuleUrls.board).toBe('https://static.brojs.ru/meetings-board/develop/index.js')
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
