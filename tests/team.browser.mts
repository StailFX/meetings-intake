import type { Browser } from 'playwright'
// Run with the intake dev server and PLAYWRIGHT_MODULE set as in mobile-shell.browser.mts.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://localhost:5173'

async function exercise(browser: Browser) {
  const page = await browser.newPage()
  page.setDefaultTimeout(30000)
  const token = 'a'.repeat(64)
  const user = { id: '1', name: 'Ольга', email: 'owner@example.org' }
  let role = 'owner'
  let expired = false
  const calls: [string, string, string | undefined][] = []
  await page.route('**/src/dev.tsx*', route => route.fulfill({
    contentType: 'text/javascript',
    body: "import { mountHosted } from '/src/entry.tsx'; window.System = undefined; mountHosted(document.getElementById('app'))",
  }))
  let releaseSession!: () => void
  const gate = new Promise<void>(resolve => { releaseSession = resolve })
  await page.route(url => url.pathname.startsWith('/api/'), async route => {
    const req = route.request()
    const path = new URL(req.url()).pathname.slice(4)
    calls.push([path, req.method(), req.headers()['x-replica-session']])
    const me = { mode: 'team', role, user, permissions: ['read'], team: { id: 't', name: 'Лес' } }
    if (path === '/session') {
      await gate
      return route.fulfill({ json: { mode: 'team' } })
    }
    if (path === '/auth/me' || expired) return route.fulfill({ status: 401, json: { detail: 'Войдите' } })
    if (path === '/auth/login' || path === '/auth/register' || path === '/invites/' + token + '/accept') {
      return route.fulfill({ json: { ...me, sessionToken: token } })
    }
    if (path === '/team/invites') return route.fulfill({ json: { token } })
    if (path === '/team/members/2' && req.method() === 'DELETE') {
      return route.fulfill({ json: { members: [{ ...user, role }] } })
    }
    if (path.startsWith('/team/members')) return route.fulfill({ json: { members: [
      { ...user, role }, { id: '2', name: 'Анна', role: 'member', email: 'a@example.org' },
    ] } })
    if (role === 'viewer' && path === '/meetings') {
      return route.fulfill({ json: { meetings: [{ id: 'm', title: 'Встреча без протокола', sourceRevisionId: 'v', meetingDate: '2026-12-10', segmentCount: 1 }] } })
    }
    if (path === '/sources/m') return route.fulfill({ json: {
      meeting: { id: 'm', title: 'Встреча без протокола' }, segmentId: null,
      segments: [{ id: 's1', text: 'Тема встречи' }], linkedTasks: [], linkedQuestions: [],
    } })
    return route.fulfill({ json: { meetings: [] } })
  })
  async function submit(label: string, password = 'demo-password') {
    await page.locator('input[name=email]').fill(user.email)
    await page.locator('input[name=password]').fill(password)
    await page.getByRole('button', { name: label, exact: true }).click()
  }

  const guestHome = page.getByRole('heading', { name: 'Встреча прошла. Что дальше?' })
  await page.goto(base + '/les#/team')
  await page.getByRole('status').first().waitFor()
  assert.equal(await page.getByText('Открываем рабочее пространство…').count(), 0)
  assert.equal(await page.locator('.rs-shell, form').count(), 0)
  releaseSession()
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'Введите email и пароль.' }).waitFor()
  assert.equal(calls.some(([p]) => p === '/auth/login'), false)
  assert.equal(await guestHome.count(), 0)
  assert.equal(page.url(), base + '/les#/team')
  await submit('Войти')
  await page.getByText('Анна', { exact: true }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  const profile = page.locator('.rs-mobile-role button').first()
  assert.equal(await profile.evaluate(el => getComputedStyle(el).color), 'rgb(217, 232, 221)')
  await profile.click()
  await page.getByRole('button', { name: 'Выйти' }).waitFor()
  await profile.press('Escape')
  assert.equal(await profile.getAttribute('aria-expanded'), 'false')
  await profile.click()
  await page.getByRole('button', { name: 'Выйти' }).press('Escape')
  assert.equal(await profile.getAttribute('aria-expanded'), 'false')
  assert.ok(await profile.evaluate(el => document.activeElement === el))
  await page.setViewportSize({ width: 1366, height: 900 })
  assert(calls.some(([p, , header]) => p === '/team/members' && header === token))
  await page.getByText('Создать приглашение').click()
  const link = page.getByLabel('Ссылка на приглашение')
  assert.equal(await link.inputValue(), base + '/les#/invite/' + token)
  await page.getByLabel('Роль: Анна').click()
  const changed = (method: string) => page.waitForResponse(r => r.url().endsWith('/team/members/2') && r.request().method() === method)
  await Promise.all([changed('PATCH'), page.getByRole('option', { name: 'Ведущий' }).click()])
  const remove = page.getByRole('button', { name: 'Удалить', exact: true })
  const dialog = page.getByRole('alertdialog', { name: 'Удалить участника «Анна» из команды?' })
  const deletes = () => calls.filter(([, method]) => method === 'DELETE').length
  await remove.click()
  await dialog.getByRole('button', { name: 'Отмена' }).click()
  await dialog.waitFor({ state: 'hidden' })
  await remove.press('Enter')
  await dialog.waitFor()
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(deletes(), 0)
  await remove.click()
  await Promise.all([changed('DELETE'), dialog.getByRole('button', { name: 'Удалить' }).press('Enter')])
  await page.getByText('Анна', { exact: true }).waitFor({ state: 'hidden' })
  assert.equal(deletes(), 1)
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.getByRole('link', { name: 'Загрузить аудио' }).click()
  await page.waitForURL(/#\/meetings\?source=audio$/)
  const audio = page.getByRole('tab', { name: 'Аудио' })
  await audio.waitFor()
  assert.equal(await audio.getAttribute('aria-selected'), 'true')
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 640 })
    await page.emulateMedia({ reducedMotion: width === 320 ? 'reduce' : 'no-preference' })
    await page.getByRole('button', { name: /Дата встречи/ }).click()
    const calendar = page.getByRole('dialog').filter({ has: page.getByRole('grid') })
    await calendar.waitFor()
    const visible = await calendar.evaluate(async el => {
      await Promise.allSettled(el.getAnimations().map(anim => anim.finished))
      const box = el.getBoundingClientRect()
      return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight &&
        box.top >= document.querySelector('.rs-side')!.getBoundingClientRect().bottom
    })
    assert.ok(visible, 'calendar overlaps navigation at ' + width)
    await page.keyboard.press('Escape')
  }
  await page.setViewportSize({ width: 1366, height: 900 })
  expired = true
  await page.getByRole('link', { name: 'Реплики', exact: true }).click()
  await page.getByRole('heading', { name: 'Вход' }).waitFor()
  expired = false
  role = 'viewer'
  await submit('Войти')
  await page.getByText('Реплики встреч', { exact: true }).waitFor()
  assert.equal(page.url(), base + '/les#/sources')
  await page.getByRole('link', { name: 'Встречи', exact: true }).click()
  await page.getByText('Реплики встреч', { exact: true }).waitFor()
  assert.equal(await page.locator('.replica-import, a[href$="/team"], a[href$="/agendas"]').count(), 0)
  assert.equal(await page.getByRole('link', { name: 'Загрузить аудио' }).count(), 0)
  await page.getByText('Встреча без протокола').waitFor()
  assert.equal(await page.getByText('Новый разбор', { exact: true }).count(), 0)
  assert.equal(await page.getByText(/Открыть встречу/).count(), 0)
  await page.getByText('Открыть транскрипт', { exact: true }).click()
  await page.getByText('Тема встречи', { exact: true }).waitFor()
  assert.equal(await page.getByText(/Открыть встречу/).count(), 0)
  await page.getByText(/Все встречи/).click()
  assert.equal(page.url(), base + '/les#/meetings')
  role = 'member'
  await page.setViewportSize({ width: 390, height: 830 })
  await page.goto(base + '/les#/invite/' + token)
  await page.locator('input[name=email]').waitFor()
  assert.equal(await guestHome.count(), 0)
  assert.equal(page.url(), base + '/les#/invite/' + token)
  await submit('Принять приглашение')
  await page.getByText('Реплики встреч', { exact: true }).waitFor()
  assert.equal(page.url(), base + '/les#/meetings')
  assert.equal(await page.locator('.replica-import').count(), 0)
  await page.getByText('Пока нет сохранённых расшифровок').waitFor()
  assert.equal(await page.getByText(/Новый разбор|Перейти к протоколу/).count(), 0)
  await page.getByRole('button', { name: /Ольга/ }).click()
  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.getByRole('heading', { name: 'Вход' }).waitFor()
  role = 'owner'
  await page.getByRole('button', { name: 'Регистрация команды' }).click()
  await page.getByRole("button", { name: "Создать команду", exact: true }).click()
  assert(await page.locator("input[name=teamName]").evaluate(el => el === document.activeElement))
  await page.getByText("Введите название команды.").waitFor()
  await page.getByText("Введите имя.").waitFor()
  await page.locator('input[name=teamName]').fill('Лес')
  await page.locator('input[name=name]').fill(user.name)
  await submit('Создать команду', 'Demo-password1!')
  await page.locator('.replica-import').waitFor()
  assert(calls.some(([p, method]) => p === '/auth/register' && method === 'POST'))
  console.log('Registration, team, invitation, expired session, read-only roles and logout passed')
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try { await exercise(browser) } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
