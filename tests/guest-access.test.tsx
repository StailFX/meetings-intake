/** @jest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as apiClient from '../src/apiClient'
import * as access from '../src/GuestAccess'
import { configureRelease } from '../src/releaseRuntime'
import Screen from '../src/Screen'
import { getMeeting, getSegment, listMeetings } from '../src/entry'

afterEach(() => {
  configureRelease(false)
  history.replaceState(null, '', '/')
  jest.restoreAllMocks()
})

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

test('password reset form validates weak password, surfaces server errors, and signs in on valid submission', async () => {
  const onSuccess = jest.fn()
  const identity: apiClient.Identity = {
    mode: 'team', role: 'member', permissions: ['read'],
    user: { id: 'u1', name: 'Анна', email: 'anna@example.org' },
    team: { id: 't1', name: 'Лес' },
  }
  const origFetch = globalThis.fetch
  let resetCalls = 0
  const receivedBodies: Array<{ url: string; body: Record<string, string> }> = []
  const jsonRes = (body: unknown, status = 200) => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => 'application/json' },
    json: async () => body,
    text: async () => JSON.stringify(body),
    clone() { return jsonRes(body, status) },
  })
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/api/session')) {
      return jsonRes({ ok: true, mode: 'team', authenticated: false }, 200)
    }
    if (url.endsWith('/api/auth/reset-password/tok-reset-123')) {
      resetCalls += 1
      receivedBodies.push({ url, body: JSON.parse(String(init?.body ?? '{}')) })
      if (resetCalls === 1) {
        return jsonRes({ detail: 'Ссылка сброса истекла.' }, 410)
      }
      return jsonRes(identity, 200)
    }
    throw new Error('Unexpected URL ' + url)
  }) as unknown as typeof fetch

  try {
    render(<access.Access session="login" retry={jest.fn()} resetToken="tok-reset-123" onSuccess={onSuccess} />)
    expect(screen.getByRole('heading', { name: 'Новый пароль' })).toBeTruthy()

    // Weak password rejected client-side without hitting the API
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'anna@example.org' } })
    fireEvent.change(screen.getByLabelText(/Новый пароль/), { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить пароль и войти' }))
    expect(resetCalls).toBe(0)

    // Strong password -> first attempt fails with server error alert (410)
    fireEvent.change(screen.getByLabelText(/Новый пароль/), { target: { value: 'Strong_Pass_2026!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить пароль и войти' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Ссылка сброса истекла.')
    expect(onSuccess).not.toHaveBeenCalled()

    // Second attempt succeeds and passes identity to onSuccess
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить пароль и войти' }))
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(identity))
    expect(receivedBodies).toHaveLength(2)
    expect(receivedBodies[1].body).toEqual({
      email: 'anna@example.org',
      password: 'Strong_Pass_2026!',
    })
  } finally {
    globalThis.fetch = origFetch
    apiClient.clearSession()
  }
})
