/** @jest-environment jsdom */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import * as client from '../src/apiClient'
import { configureRelease } from '../src/releaseRuntime'
import { Team, buildPublicLink, type Member } from '../src/Team'

const validToken = 'a'.repeat(64)
const validToken2 = 'b'.repeat(64)

const ownerAccount: client.Identity = {
  mode: 'team',
  user: { id: 'u1', name: 'Ольга', email: 'olga@example.org' },
  team: { id: 't1', name: 'Команда Лес', plan: 'free', monthlyRunsUsed: 1 },
  role: 'owner',
  permissions: ['read', 'write', 'team:manage'],
}

const memberAccount: client.Identity = {
  ...ownerAccount,
  user: { id: 'u2', name: 'Иван', email: 'ivan@example.org' },
  role: 'member',
  permissions: ['read'],
}

const membersFixture: Member[] = [
  { id: 'u1', name: 'Ольга', email: 'olga@example.org', role: 'owner', openTaskCount: 0 },
  { id: 'u2', name: 'Иван', email: 'ivan@example.org', role: 'member', openTaskCount: 2 },
]

beforeEach(() => {
  configureRelease({ local: false, brojs: false })
  history.replaceState(null, '', '/team')
})

test('buildPublicLink strips query params and handles /Les case-insensitively', () => {
  configureRelease({ local: false, brojs: true })
  expect(
    buildPublicLink('invite', validToken, { pathname: '/Les/', origin: 'https://ift-1.brojs.ru' }),
  ).toBe(`https://ift-1.brojs.ru/Les#/invite/${validToken}`)
  expect(
    buildPublicLink('reset-password', validToken, { pathname: '/les', origin: 'https://ift-1.brojs.ru' }),
  ).toBe(`https://ift-1.brojs.ru/les#/reset-password/${validToken}`)

  // Even when window.location has sandbox/ff query params, generated links never leak them!
  history.replaceState(null, '', '/Les?sandbox=1&ff_agenda=0#/team')
  expect(buildPublicLink('invite', validToken)).toBe(`${location.origin}/Les#/invite/${validToken}`)

  history.replaceState(null, '', '/meetings-intake?sandbox=1&ff_auth=1#/team')
  expect(buildPublicLink('invite', validToken)).toBe(`${location.origin}/meetings-intake#/invite/${validToken}`)

  configureRelease({ local: false, brojs: false })
  history.replaceState(null, '', '/team?ff_monetization=0')
  expect(buildPublicLink('invite', validToken)).toBe(`${location.origin}/invite/${validToken}`)
})

test('flags.monetization === false hides billing panel and configuredApp limits/price apply when enabled', async () => {
  configureRelease({
    local: false,
    brojs: false,
    featureFlags: { monetization: false },
    appConfig: { freeLimit: 5, teamLimit: 50, teamPrice: 2990 },
  })
  jest.spyOn(client, 'apiJson').mockImplementation(async (path: string) => {
    if (path === '/team/members') return { members: membersFixture }
    if (path === '/team/invites') return { invites: [] }
    return {}
  })
  const billingSpy = jest.spyOn(client, 'getTeamBilling').mockResolvedValue(null)

  const { unmount } = render(<Team account={ownerAccount} />)
  await screen.findByText('Иван')
  expect(screen.queryByText('Тариф и лимиты')).toBeNull()
  expect(billingSpy).not.toHaveBeenCalled()
  unmount()

  // With monetization enabled, configuredApp pricing and fallback quota limits are rendered
  configureRelease({
    local: false,
    brojs: false,
    featureFlags: { monetization: true },
    appConfig: { freeLimit: 5, teamLimit: 50, teamPrice: 2990 },
  })
  render(<Team account={ownerAccount} />)
  await screen.findByText('Тариф и лимиты')
  expect(screen.getByText(/5 авторазборов текста в месяц/)).toBeTruthy()
  expect(screen.getByText(/50 авторазборов текста в месяц/)).toBeTruthy()
  expect(screen.getByText('2 990 ₽ / мес')).toBeTruthy()
  expect(screen.getByRole('progressbar', { name: 'Квота авторазборов' }).getAttribute('aria-valuetext')).toBe('1 из 5')
})

test('non-owner sees read-only restrictions and cannot invite or change plan', async () => {
  jest.spyOn(client, 'apiJson').mockResolvedValue({ members: membersFixture })
  jest.spyOn(client, 'getTeamBilling').mockResolvedValue({ plan: 'free', monthlyRunsUsed: 1, monthlyRunsLimit: 3 })

  render(<Team account={memberAccount} />)
  await screen.findByText('Ольга')
  expect(screen.queryByText('Пригласить участника')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Удалить' })).toBeNull()
  expect(screen.queryByRole('button', { name: /Переключить на Team/ })).toBeNull()
  expect(screen.getByText(/Состав команды доступен для просмотра/)).toBeTruthy()
  expect(screen.getByText(/Изменять тариф может только владелец команды/)).toBeTruthy()
})

test('owner can create/reissue/revoke invites, validate password-reset token, remove member, and handle missing FormData email safely', async () => {
  const initialInvites: client.TeamInvite[] = [
    {
      id: 'inv-1',
      role: 'member',
      email: 'new@example.org',
      status: 'active',
      createdAt: '2026-12-01T10:00:00Z',
      expiresAt: '2026-12-30T10:00:00Z',
      usedAt: null,
      revokedAt: null,
    },
  ]
  const notifySpy = jest.spyOn(client, 'notifyEntity').mockImplementation(() => {})
  jest.spyOn(client, 'getTeamBilling').mockResolvedValue({ plan: 'free', monthlyRunsUsed: 1, monthlyRunsLimit: 3 })
  let resetTokenResponse = 'not-a-valid-token'

  const apiSpy = jest.spyOn(client, 'apiJson').mockImplementation(async (path: string, body?: object, options?: { method?: string }) => {
    if (path === '/team/members') return { members: membersFixture }
    if (path === '/team/invites' && !body) return { invites: initialInvites }
    if (path === '/team/invites' && body) return { id: 'inv-2', token: validToken }
    if (path === '/team/invites/inv-1/reissue') return { id: 'inv-1', token: validToken2, invites: initialInvites }
    if (path === '/team/invites/inv-1' && options?.method === 'DELETE') {
      return { invites: [{ ...initialInvites[0], status: 'revoked' as const }] }
    }
    if (path === '/team/members/u1/password-reset') {
      return {
        id: 'pr-1',
        token: resetTokenResponse,
        resetUrl: '/reset-password/' + resetTokenResponse,
        email: 'olga@example.org',
        userName: 'Ольга',
        expiresAt: '2026-12-22T12:00:00Z',
      }
    }
    if (path.startsWith('/team/members/u2') && options?.method === 'DELETE') {
      return { members: [membersFixture[0]], reassignedTasks: 2 }
    }
    return {}
  })

  render(<Team account={ownerAccount} apiBaseUrl="/custom-api" />)
  await screen.findByText('Иван')
  expect(screen.getByText('2 открытых поручения')).toBeTruthy()

  // Submit invite form WITHOUT an email input present in FormData (regression: must NOT coerce null -> "null")
  const inviteBtn = screen.getByRole('button', { name: 'Создать приглашение' })
  const inviteForm = inviteBtn.closest('form') as HTMLFormElement
  const emailInput = inviteForm.querySelector('input[name="email"]') as HTMLInputElement
  emailInput.disabled = true
  fireEvent.submit(inviteForm)

  await waitFor(() => expect(screen.getByLabelText('Ссылка на приглашение')).toBeTruthy())
  expect((screen.getByLabelText('Ссылка на приглашение') as HTMLInputElement).value).toBe(`${location.origin}/invite/${validToken}`)
  expect(apiSpy).toHaveBeenCalledWith('/team/invites', { role: 'member' }, { apiBaseUrl: '/custom-api' })
  emailInput.disabled = false

  // Reissue invite
  fireEvent.click(screen.getByRole('button', { name: 'Перевыпустить' }))
  await waitFor(() =>
    expect((screen.getByLabelText('Ссылка на приглашение') as HTMLInputElement).value).toBe(`${location.origin}/invite/${validToken2}`),
  )

  // Revoke invite
  fireEvent.click(screen.getByRole('button', { name: 'Отозвать' }))
  await screen.findByText('Отозвано')

  // Password reset with invalid token must NOT open dialog and must surface an alert
  fireEvent.click(screen.getByRole('button', { name: 'Ссылка для смены пароля' }))
  await screen.findByRole('alert')
  expect(screen.queryByRole('dialog')).toBeNull()

  // Password reset with valid 64-hex token opens dialog with clean link
  resetTokenResponse = validToken
  fireEvent.click(screen.getByRole('button', { name: 'Ссылка для смены пароля' }))
  const resetInput = await screen.findByLabelText('Ссылка для сброса пароля')
  expect((resetInput as HTMLInputElement).value).toBe(`${location.origin}/reset-password/${validToken}`)
  fireEvent.click(screen.getByRole('button', { name: 'Готово' }))

  // Remove member with open tasks -> dialog shows warning & confirms DELETE -> notifies 'task'
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  const alertDialog = await screen.findByRole('alertdialog')
  expect(alertDialog.textContent).toContain('2 открытых поручения')
  const confirmDelete = alertDialog.querySelectorAll('button')
  fireEvent.click(confirmDelete[confirmDelete.length - 1])

  await waitFor(() => expect(screen.queryByText('Иван')).toBeNull())
  expect(notifySpy).toHaveBeenCalledWith('task')
})
