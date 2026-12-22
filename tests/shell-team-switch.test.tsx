/** @jest-environment jsdom */
import { randomUUID } from 'node:crypto'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { configureStore } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import * as audioApi from '../src/audioApi'
import * as client from '../src/apiClient'
import { localMeetings, sharedMeetings } from '../src/meetingApi'
import { configureRelease, DEFAULT_FEATURE_FLAGS, type FeatureFlags } from '../src/releaseRuntime'
import Shell from '../src/Shell'
import { createWorkspaceStore } from '../src/store'

Object.defineProperty(crypto, 'randomUUID', { value: randomUUID })
Object.assign(window, {
  scrollTo: jest.fn(),
  matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  ResizeObserver: class { observe() {} disconnect() {} },
})

const teamA: client.Identity = {
  mode: 'team',
  user: { id: 'u1', name: 'Ольга', email: 'olga@example.org' },
  team: { id: 'team-a', name: 'Команда Альфа', plan: 'free', monthlyRunsUsed: 1, monthlyRunsLimit: 3 },
  role: 'owner',
  permissions: ['read', 'write', 'team:manage'],
  teams: [
    { id: 'team-a', name: 'Команда Альфа', role: 'owner' },
    { id: 'team-b', name: 'Команда Бета', role: 'owner' },
  ],
}

const teamB: client.Identity = {
  ...teamA,
  team: { id: 'team-b', name: 'Команда Бета', plan: 'team', monthlyRunsUsed: 4, monthlyRunsLimit: 30 },
}

function setupShell(
  initialPath: string,
  initialAccount: client.Identity,
  flags: Partial<FeatureFlags> = {},
) {
  configureRelease({ local: false, brojs: false, featureFlags: { ...DEFAULT_FEATURE_FLAGS, auth: true, ...flags } })
  history.replaceState(null, '', initialPath)
  jest.spyOn(audioApi, 'list').mockResolvedValue([])
  jest.spyOn(localMeetings, 'list').mockResolvedValue([])
  jest.spyOn(sharedMeetings, 'list').mockResolvedValue([])
  jest.spyOn(client, 'getIdentity').mockResolvedValue(initialAccount)
  const services = client.createApiServices(() => initialAccount.user.name)
  jest.spyOn(services, 'listMeetings').mockResolvedValue([])
  jest.spyOn(services, 'listSourceMeetings').mockResolvedValue([])
  jest.spyOn(services, 'listTasks').mockResolvedValue([])
  jest.spyOn(services, 'listQuestions').mockResolvedValue([])
  jest.spyOn(services, 'listAgendas').mockResolvedValue([])
  jest.spyOn(client, 'createApiServices').mockReturnValue(services)
  const store = createWorkspaceStore({
    actor: initialAccount.user.name,
    flags: { ...DEFAULT_FEATURE_FLAGS, auth: true, ...flags },
  })
  const view = render(
    <Provider store={store}>
      <Shell />
    </Provider>,
  )
  return { view, services, store }
}

afterEach(() => {
  delete window.System
  client.clearSession()
})

test('switching teams disposes remoteWarmCache and clears team caches so stale Team A data never leaks', async () => {
  const unmounts: string[] = []
  const mounts: string[] = []
  const remoteModule = {
    contractVersion: 1 as const,
    mount: jest.fn((outlet: HTMLElement, context: { auth?: { team?: { id: string } } }) => {
      const teamId = context.auth?.team?.id ?? 'unknown'
      mounts.push(teamId)
      outlet.textContent = `Доска:${teamId}`
      return {
        unmount: () => {
          unmounts.push(teamId)
        },
      }
    }),
  }
  window.System = { import: jest.fn().mockResolvedValue(remoteModule) }

  const apiSpy = jest.spyOn(client, 'apiJson').mockImplementation(async (path: string) => {
    if (path === '/team/members') {
      return { members: [{ id: 'u1', name: 'Ольга', email: 'olga@example.org', role: 'owner' }] }
    }
    if (path === '/team/invites') {
      return { invites: [] }
    }
    return {}
  })
  const switchSpy = jest.spyOn(client, 'switchTeam').mockResolvedValue(teamB)

  setupShell('/board', teamA)
  await screen.findByText('Доска:team-a')
  expect(mounts).toEqual(['team-a'])
  expect(unmounts).toEqual([])

  // Visit Team A tab to populate teamCache
  fireEvent.click(screen.getByRole('link', { name: 'Команда' }))
  await screen.findByRole('heading', { name: 'Команда Альфа' })
  const membersCallsBeforeSwitch = apiSpy.mock.calls.filter(([p]) => p === '/team/members').length
  expect(membersCallsBeforeSwitch).toBeGreaterThanOrEqual(1)

  // Switch from Team A to Team B via UserMenu
  const profileButtons = screen.getAllByRole('button', { name: /Ольга/ })
  fireEvent.click(profileButtons[profileButtons.length - 1])
  fireEvent.click(screen.getByRole('button', { name: /Команда Бета/ }))

  await waitFor(() => expect(switchSpy).toHaveBeenCalledWith('team-b', '/api'))
  await screen.findByRole('heading', { name: 'Команда Бета' })
  // Old Team A warm remote was disposed on team switch
  expect(unmounts).toEqual(['team-a'])
  // Team B re-fetches /team/members instead of reusing Team A's teamCache
  await waitFor(() => {
    const membersCallsAfterSwitch = apiSpy.mock.calls.filter(([p]) => p === '/team/members').length
    expect(membersCallsAfterSwitch).toBeGreaterThan(membersCallsBeforeSwitch)
  })

  // Opening /board now mounts fresh Team B remote, never reusing Team A's outlet
  fireEvent.click(screen.getByRole('link', { name: 'Доска поручений' }))
  await screen.findByText('Доска:team-b')
  expect(mounts).toEqual(['team-a', 'team-b'])
})

test('billing refresh on run event does NOT dispose remoteWarmCache or wipe unsaved meeting drafts (P0-2)', async () => {
  const unmount = jest.fn()
  const mount = jest.fn((outlet: HTMLElement) => {
    outlet.textContent = 'Тёплая доска'
    return { unmount }
  })
  window.System = { import: jest.fn().mockResolvedValue({ contractVersion: 1, mount }) }
  jest.spyOn(client, 'apiJson').mockResolvedValue({ members: [] })
  const billingSpy = jest.spyOn(client, 'getTeamBilling').mockResolvedValue({
    plan: 'free',
    monthlyRunsUsed: 2,
    monthlyRunsLimit: 3,
  })

  const { services } = setupShell('/board', teamA)
  await screen.findByText('Тёплая доска')
  expect(screen.getByText('1 / 3')).toBeTruthy()

  // Navigate to /meetings and type an unsaved draft title (board stays warm in remoteWarmCache)
  fireEvent.click(screen.getByRole('link', { name: 'Встречи' }))
  const titleInput = await screen.findByLabelText(/Название/i)
  fireEvent.change(titleInput, { target: { value: 'Черновик важной встречи' } })
  expect((titleInput as HTMLInputElement).value).toBe('Черновик важной встречи')
  expect(unmount).not.toHaveBeenCalled()

  // Trigger a 'run' entity notification which updates session.team.monthlyRunsUsed from 1 -> 2
  act(() => {
    services.notify('run')
  })

  await waitFor(() => expect(billingSpy).toHaveBeenCalled())
  await screen.findByText('2 / 3')

  // P0-2 regression checks: warm cache was NOT disposed and unsaved draft was NOT wiped!
  expect(unmount).not.toHaveBeenCalled()
  expect((screen.getByLabelText(/Название/i) as HTMLInputElement).value).toBe('Черновик важной встречи')

  // Switching back to /board reuses the warm remote without remounting
  fireEvent.click(screen.getByRole('link', { name: 'Доска поручений' }))
  await screen.findByText('Тёплая доска')
  expect(mount).toHaveBeenCalledTimes(1)
})

test('logout transitions to login even when /auth/logout returns 401 (P1-2)', async () => {
  jest.spyOn(client, 'apiJson').mockImplementation(async (path: string) => {
    if (path === '/auth/logout') {
      throw Object.assign(new Error('Сессия уже завершена.'), { status: 401 })
    }
    return { members: [] }
  })

  setupShell('/meetings', teamA, { landing: false })
  await screen.findByRole('heading', { name: 'Встречи' })

  const profileButtons = screen.getAllByRole('button', { name: /Ольга/ })
  fireEvent.click(profileButtons[profileButtons.length - 1])
  fireEvent.click(screen.getByRole('button', { name: 'Выйти' }))

  await screen.findByRole('heading', { name: 'Вход' })
  expect(screen.queryByText('Не удалось выйти. Повторите попытку.')).toBeNull()
})

test('flags.monetization === false hides the sidebar plan badge (P1-6)', async () => {
  jest.spyOn(client, 'apiJson').mockResolvedValue({ members: [] })
  const billingSpy = jest.spyOn(client, 'getTeamBilling').mockResolvedValue({
    plan: 'free',
    monthlyRunsUsed: 2,
    monthlyRunsLimit: 3,
  })

  setupShell('/meetings', teamA, { monetization: false })
  await screen.findByRole('heading', { name: 'Встречи' })

  expect(screen.queryByTitle('Тариф и лимиты авторазборов команды')).toBeNull()
  expect(screen.queryByText('1 / 3')).toBeNull()
  expect(billingSpy).not.toHaveBeenCalled()
})

test('Shell mounts its own workspace store when wrapped in an unrelated outer Redux Provider', async () => {
  configureRelease({ local: false, brojs: false, featureFlags: { ...DEFAULT_FEATURE_FLAGS, auth: false } })
  history.replaceState(null, '', '/meetings')
  jest.spyOn(audioApi, 'list').mockResolvedValue([])
  jest.spyOn(sharedMeetings, 'list').mockResolvedValue([])
  jest.spyOn(client, 'getIdentity').mockResolvedValue(null)
  const services = client.createApiServices(() => 'Анна')
  jest.spyOn(services, 'listMeetings').mockResolvedValue([])
  jest.spyOn(client, 'createApiServices').mockReturnValue(services)

  const foreignStore = configureStore({
    reducer: { hostApp: (state = { ready: true }) => state },
  })
  render(
    <Provider store={foreignStore}>
      <Shell />
    </Provider>,
  )
  await screen.findByRole('heading', { name: 'Встречи' })
})

test('Shell mounts a single AccountDialogs instance for desktop/mobile UserMenu and keeps inline confirmation on name save (D-05)', async () => {
  jest.spyOn(client, 'apiJson').mockResolvedValue({ members: [] })
  const updatedAccount: client.Identity = {
    ...teamA,
    user: { ...teamA.user, name: 'Ольга Новая' },
  }
  const updateSpy = jest.spyOn(client, 'updateProfile').mockResolvedValue({
    account: updatedAccount,
    syncedTasks: 2,
  })

  setupShell('/meetings', teamA)
  await screen.findByRole('heading', { name: 'Встречи' })

  // Both mobile (.rs-mobile-role, display:none on desktop) and desktop UserMenu triggers render, with 0 dialogs mounted
  const profileTriggers = screen.getAllByRole('button', { name: /Ольга/, hidden: true })
  expect(profileTriggers.length).toBe(2)
  expect(screen.queryAllByRole('dialog')).toHaveLength(0)

  // Open Profile & Password dialog from the desktop trigger
  fireEvent.click(profileTriggers[1])
  fireEvent.click(screen.getByRole('button', { name: 'Профиль и пароль' }))
  expect(screen.getAllByRole('dialog')).toHaveLength(1)

  // Type into password field AND change display name; saving name must keep both status text & password draft
  const currentPw = screen.getByLabelText(/Текущий пароль/i) as HTMLInputElement
  fireEvent.change(currentPw, { target: { value: 'keep-me-123' } })
  const nameInput = screen.getByLabelText(/^Имя/i) as HTMLInputElement
  fireEvent.change(nameInput, { target: { value: 'Ольга Новая' } })
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить имя' }))

  await waitFor(() => expect(updateSpy).toHaveBeenCalledWith('Ольга Новая', '/api'))
  const dialogs = screen.getAllByRole('dialog')
  expect(dialogs).toHaveLength(1)
  await within(dialogs[0]).findByText('Имя обновлено и синхронизировано на 2 поручениях.')
  expect((screen.getByLabelText(/Текущий пароль/i) as HTMLInputElement).value).toBe('keep-me-123')
  expect(screen.getAllByRole('button', { name: /Ольга Новая/, hidden: true }).length).toBe(2)
})
