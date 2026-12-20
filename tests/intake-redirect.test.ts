import fixture from '../.tasks/fixtures/intake_les_sample.json'

jest.mock('../src/Screen', () => () => null)
jest.mock('react-dom/client', () => ({ createRoot: () => ({ render() {}, unmount() {} }) }))

import { mount, unmount } from '../src/entry'

const load = jest.fn()
const replace = jest.fn()
const open = () => mount(() => null, {} as HTMLElement)

beforeEach(() => {
  jest.useFakeTimers()
  const location = Object.assign(new URL(fixture.from, 'https://ift-1.brojs.ru'), { replace })
  Object.assign(globalThis, { location, window: { location, System: { import: load } } })
  load.mockReset()
})
afterEach(() => {
  unmount()
  jest.useRealTimers()
  Reflect.deleteProperty(globalThis, 'window')
  Reflect.deleteProperty(globalThis, 'location')
})

test('old source links open the same revision through the Les route in Fire', async () => {
  load.mockResolvedValue({ getNavigationValue: (key: string) => key === 'les.main' ? '/workspace' : '/les' })
  await open()
  expect(replace).toHaveBeenCalledWith(fixture.to.replace('/les', '/workspace'))
})

test('the original Les namespace is supported', async () => {
  load.mockResolvedValue({ getNavigationValue: (key: string) => key === 'Les.main' ? '/Les' : undefined })
  await open()
  expect(replace).toHaveBeenCalledWith(fixture.to.replace('/les', '/Les'))
})

test.each(['//other.site', '/meetings-intake/', 'https://other.site', '/..', '/evil?x', '/meetings-intake'])(
  'unsafe or looping navigation %s falls back to the same origin', async path => {
    load.mockResolvedValue({ getNavigationValue: () => path })
    await open()
    expect(replace).toHaveBeenCalledWith(fixture.to)
  },
)

test.each(fixture.unavailable)('direct links survive a Fire failure (%s)', async failure => {
  if (failure === 'timeout') load.mockReturnValue(new Promise(() => {}))
  else load.mockRejectedValue(new Error(String(failure)))
  const pending = open()
  await jest.advanceTimersByTimeAsync(5000)
  await pending
  expect(replace).toHaveBeenCalledWith(fixture.to)
})

test('a late response cannot redirect a user who has left Intake', async () => {
  load.mockResolvedValue({})
  const pending = open()
  unmount()
  await pending
  expect(replace).not.toHaveBeenCalled()
})
