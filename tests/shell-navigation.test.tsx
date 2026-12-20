/** @jest-environment jsdom */
import { randomUUID } from 'node:crypto'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { Provider } from 'react-redux'
import * as audioApi from '../src/audioApi'
import Shell from '../src/Shell'
import * as agenda from '../src/AgendaScreen'
import * as client from '../src/apiClient'
import * as sandbox from '../src/sandboxServices'
import { localMeetings, sharedMeetings } from '../src/meetingApi'
import { createWorkspaceStore } from '../src/store'
import { configureRelease, DEFAULT_FEATURE_FLAGS, type FeatureFlags } from '../src/releaseRuntime'

Object.defineProperty(crypto, 'randomUUID', { value: randomUUID })
Object.assign(window, {
  scrollTo: jest.fn(),
  matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  ResizeObserver: class { observe() {} disconnect() {} },
})

function openShell(path: string, flags: Partial<FeatureFlags> = {}, local = false) {
  configureRelease({ local, brojs: local })
  history.replaceState(null, '', local ? '/les#' + path : path)
  jest.spyOn(audioApi, 'list').mockResolvedValue([])
  jest.spyOn(client, 'apiJson').mockResolvedValue({ members: [] })
  const services = client.createApiServices(() => 'Олег')
  const suggest = jest.spyOn(services, 'suggestAgenda').mockResolvedValue({
    title: 'Планёрка', items: [{ title: 'Вопрос', minutes: 5, lead: 'Олег', ref: null, reason: '' }], mode: 'manual',
  })
  jest.spyOn(services, 'listMeetings').mockResolvedValue([])
  jest.spyOn(services, 'listTasks').mockResolvedValue([])
  jest.spyOn(services, 'listQuestions').mockResolvedValue([])
  jest.spyOn(client, 'getIdentity').mockResolvedValue(null)
  jest.spyOn(client, 'createApiServices').mockReturnValue(services)
  jest.spyOn(sandbox, 'createSandboxServices').mockReturnValue(services)
  jest.spyOn(localMeetings, 'list').mockResolvedValue([])
  jest.spyOn(sharedMeetings, 'list').mockResolvedValue([])
  const store = createWorkspaceStore({
    actor: 'Олег', toast: 'Настройки применены', flags: { ...DEFAULT_FEATURE_FLAGS, ...flags },
  })
  render(<Provider store={store}><Shell /></Provider>)
  return suggest
}

test.each([
  { path: '/agendas', name: 'Повестка', flags: { agenda: false } },
  { path: '/followup', name: 'Сводка', flags: { followup: false } },
])('disabled $name is absent from navigation and offers a route back to meetings', async ({ path, name, flags }) => {
  openShell(path, { ...flags, demoSeed: false })
  await screen.findByRole('heading', { name: `Раздел «${name}» недоступен` })
  const sections = within(screen.getByRole('navigation', { name: 'Разделы' }))
  expect(sections.queryByRole('link', { name })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Загрузить примеры' })).toBeNull()
  screen.getByText('Настройки применены')
  fireEvent.click(screen.getByRole('button', { name: 'Перейти ко встречам' }))
  await screen.findByRole('heading', { name: 'Встречи' })
  expect(location.pathname).toBe('/meetings')
  sections.getByRole('link', { name: 'Встречи', current: 'page' })
  screen.getByRole('main')
})

test('sandbox links retain the hash route and explain local storage and analysis limits', async () => {
  openShell('/meetings', {}, true)
  await screen.findByRole('heading', { name: 'Встречи' })
  screen.getByRole('main')
  screen.getByText(/Данные сохраняются только в этом браузере/)
  fireEvent.click(screen.getByRole('link', { name: 'Протокол' }))
  await screen.findByText(/Автоматический разбор протокола доступен в общем пространстве/)
  expect(location.hash).toBe('#/protocols')
  fireEvent.click(screen.getByRole('button', { name: 'Импортировать встречу' }))
  await screen.findByRole('heading', { name: 'Встречи' })
  expect(location.pathname + location.hash).toBe('/les#/meetings')
})

test.each([true, false])('agenda requests respect the shell aiParse flag set to %s', async aiParse => {
  const suggest = openShell('/agendas/new', { aiParse })
  fireEvent.click(await screen.findByRole('button', { name: 'Собрать черновик повестки' }))
  await screen.findByDisplayValue('Вопрос')
  expect(suggest).toHaveBeenCalledWith(expect.objectContaining({ mode: aiParse ? 'live' : 'manual' }))
})

test.each(['Повторить', 'К списку встреч'])('agenda crash recovery via «%s» works without reloading', async action => {
  const originalError = console.error
  jest.spyOn(console, 'error').mockImplementation((...args) => {
    if (!args.some(arg => String(arg).includes('Agenda offline') || String(arg).includes('The above error occurred'))) {
      originalError(...args)
    }
  })
  const Agenda = agenda.default
  let offline = true
  jest.spyOn(agenda, 'default').mockImplementation(props => {
    if (offline) throw new Error('Agenda offline')
    return <Agenda {...props} />
  })
  openShell('/agendas/new')
  const recovery = await screen.findByRole('button', { name: action })
  expect(screen.getByRole('alert').textContent).toContain('не открылся')
  offline = false
  fireEvent.click(recovery)
  if (action === 'Повторить') {
    await screen.findByRole('button', { name: 'Собрать черновик повестки' })
  } else {
    await screen.findByRole('heading', { name: 'Встречи' })
    expect(location.pathname).toBe('/meetings')
  }
  expect(screen.queryByRole('alert')).toBeNull()
})

test.each([
  { reduced: false, elapsed: 60 },
  { reduced: false, elapsed: 125 },
  { reduced: true, elapsed: 0 },
  { reduced: false, elapsed: 150, slow: true },
])('Board survives Back after $elapsed ms (reduced motion $reduced)', async ({ reduced, elapsed, slow }) => {
  jest.useFakeTimers()
  const media = window.matchMedia
  window.matchMedia = query => ({ ...media(query), matches: reduced })
  const live = new Set<HTMLElement>()
  const mount = jest.fn((outlet: HTMLElement, { route, navigate }: { route: string; navigate(path: string): void }) => {
    live.add(outlet)
    const button = document.createElement('button')
    button.textContent = route === '/board' ? 'Задача 42' : 'Карточка 42'
    button.onclick = () => navigate('/board/tasks/42')
    outlet.append(button)
    return { unmount: () => { live.delete(outlet) } }
  })
  const module = { contractVersion: 1, mount }
  const load = jest.fn().mockResolvedValue(module)
  let finish!: () => void
  if (slow) {
    load.mockResolvedValueOnce(module).mockReturnValueOnce(new Promise(resolve => { finish = () => resolve(module) }))
  }
  window.System = { import: load }
  try {
    openShell('/board')
    const task = await screen.findByRole('button', { name: 'Задача 42' })
    fireEvent.click(task)
    expect(location.pathname).toBe('/board/tasks/42')
    await act(() => jest.advanceTimersByTimeAsync(elapsed))
    if (!slow && (reduced || elapsed >= 120)) screen.getByText('Карточка 42')
    act(() => {
      history.replaceState(null, '', '/board')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await act(() => jest.advanceTimersByTimeAsync(200))
    if (slow) await act(async () => { finish() })
    const restored = screen.getByRole('button', { name: 'Задача 42' })
    if (!reduced && elapsed < 120) {
      expect(restored).toBe(task)
      expect(mount).toHaveBeenCalledTimes(1)
    }
    expect(live.size).toBe(1)
    fireEvent.click(restored)
    await act(() => jest.advanceTimersByTimeAsync(200))
    screen.getByText('Карточка 42')
    expect(live.size).toBe(1)
  } finally {
    window.matchMedia = media
    delete window.System
    jest.useRealTimers()
  }
})
