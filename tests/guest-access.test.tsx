/** @jest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react'
import * as access from '../src/GuestAccess'
import { configureRelease } from '../src/releaseRuntime'
import Screen from '../src/Screen'
import { getMeeting, getSegment, listMeetings } from '../src/entry'

// jsdom does not implement scrolling when the registration heading receives focus.
HTMLElement.prototype.scrollIntoView = jest.fn()

const loadWorkspace = jest.fn()
jest.mock('../src/Shell', () => { loadWorkspace(); return () => null })
const loadReaders = jest.fn(() => ({
  getMeeting: async (id: string, revision: string) => ({ id, revision }),
  getSegment: async (meeting: string, id: string) => ({ meeting, id }),
  listMeetings: async () => [{ id: 'm1' }],
}))
jest.mock('../src/meetingApi', () => loadReaders())

Object.assign(window, {
  scrollTo: jest.fn(),
  matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  ResizeObserver: class { observe() {} disconnect() {} },
  IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
})

function open(path: string, session: access.SessionControl['session'] = 'login', landing = true) {
  configureRelease({ brojs: true, local: false, featureFlags: { landing } })
  history.replaceState(null, '', '/les#' + path)
  jest.spyOn(access, 'useSession').mockReturnValue({
    session, account: typeof session === 'object' ? session : null, retry: jest.fn(), setSession: jest.fn(),
  })
  render(<Screen />)
}

test('disabling the landing page opens login and still allows registration', async () => {
  open('/', 'login', false)
  await screen.findByRole('heading', { name: 'Вход' })
  fireEvent.click(screen.getByRole('button', { name: 'Регистрация команды' }))
  await screen.findByRole('heading', { name: 'Регистрация команды' })
  expect(loadWorkspace).not.toHaveBeenCalled()
})

test('guests can navigate from the landing page to sign-in without downloading the workspace', async () => {
  jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  open('/')
  fireEvent.click(screen.getAllByRole('button', { name: 'Войти' })[0])
  await screen.findByRole('heading', { name: 'Вход' })
  expect(location.hash).toBe('#/login')
  expect(loadWorkspace).not.toHaveBeenCalled()
})

test('a guest registration link opens the team form', () => {
  open('/register')
  expect(screen.getByRole('heading', { name: 'Регистрация команды' })).toBeTruthy()
  expect(loadWorkspace).not.toHaveBeenCalled()
})

test('an invite link takes priority over an existing team session', () => {
  open('/invite/abc123', {
    mode: 'team', role: 'owner', permissions: ['read'],
    user: { id: '1', name: 'Анна', email: 'a@example.org' },
    team: { id: 't', name: 'Лес' },
  })
  expect(screen.getByRole('heading', { name: 'Принять приглашение' })).toBeTruthy()
  expect(loadWorkspace).not.toHaveBeenCalled()
})

test.each(['/', '/board'])('while checking access to %s, private content stays unavailable', path => {
  open(path, 'loading')
  expect(screen.getByRole('status', { busy: true })).toBeTruthy()
  expect(loadWorkspace).not.toHaveBeenCalled()
})

test('public meeting readers load on demand and preserve revision and segment identity', async () => {
  expect(loadReaders).not.toHaveBeenCalled()
  await expect(getMeeting('m1', 'r1')).resolves.toEqual({ id: 'm1', revision: 'r1' })
  await expect(getSegment('m1', 'r1:s1')).resolves.toEqual({ meeting: 'm1', id: 'r1:s1' })
  await expect(listMeetings()).resolves.toEqual([{ id: 'm1' }])
  expect(loadReaders).toHaveBeenCalledTimes(1)
})
