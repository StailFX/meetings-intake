#!/usr/bin/env node
import fixture from '../fixtures/transcript_v1_sample.json' with { type: 'json' }
// Creates one synthetic meeting, a published task and a linked agenda on the selected stage.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
import chooseMeetingDate from './meeting-date.mts'

const baseURL = process.env.REPLICA_TEST_ORIGIN || 'http://127.0.0.1:18677'
const username = process.env.REPLICA_TEST_USERNAME
const password = process.env.REPLICA_TEST_PASSWORD
const suffix = randomUUID().slice(0, 8)
const title = 'Проверка импорта ' + suffix
const task = 'Проверить синтетическую смету ' + suffix
const agenda = 'Контроль исходной реплики ' + suffix

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    assert.equal(Boolean(username), Boolean(password), 'Для Basic Auth нужны логин и пароль')
    const options = { baseURL, ...(username && password ? { httpCredentials: { username, password, origin: new URL(baseURL).origin } } : {}) }
    const author = await browser.newContext(options)
    const page = await author.newPage()
    page.setDefaultTimeout(15000)
    await page.goto('/meetings')
    await page.getByRole('textbox', { name: 'Название', exact: true }).fill(title)
    await chooseMeetingDate(page, '2026-12-09')
    await page.getByLabel('Участники для протокола').fill('Анна, Олег')
    await page.getByRole('tab', { name: 'Файл' }).click()
    await page.getByRole('tabpanel').locator('input[type="file"]').setInputFiles({
      name: 'synthetic.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture.input.glossa)),
    })
    await page.getByRole('button', { name: 'Предпросмотр' }).click()
    await page.getByText('0–1.04 с', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Сохранить встречу' }).click()
    await page.waitForURL(/\/meetings\/[\w-]+$/)
    const meeting = new URL(page.url()).pathname
    const firstSource = await page.getByRole('link', { name: 'Открыть реплику 1', exact: true }).getAttribute('href')
    assert.ok(firstSource)
    const revision = decodeURIComponent(firstSource.split('/').pop()!).split(':')[0]
    await page.getByRole('combobox', {name:'Способ разбора'}).click()
    await page.getByRole('option', {name:'По репликам'}).click()
    await page.getByRole('button', { name: 'Подготовить черновик протокола' }).click()
    await page.getByRole('link', { name: 'Открыть протокол' }).click()
    await page.waitForURL(/\/protocols\/[\w-]+$/)
    const protocol = new URL(page.url()).pathname
    const row = page.getByRole('article', { name: 'Смету к пятнице.', exact: true })
    const titleField = row.getByRole('textbox')
    await titleField.waitFor()
    assert.equal(await titleField.evaluate(field => Array.from(document.querySelectorAll('[id]')).filter(el => el.id === field.id).length), 1, 'У поля должен быть уникальный ID во всём документе')
    await row.getByText('Формулировка', { exact: true }).click()
    assert.ok(await titleField.evaluate(field => document.activeElement === field), 'Подпись фокусирует поле протокола')
    await row.getByLabel('Формулировка').fill(task)
    await row.getByRole('combobox', { name: 'Исполнитель', exact: true }).click()
    await page.getByRole('option', { name: 'Анна', exact: true }).click()
    await chooseMeetingDate(page, '2026-12-18', row.getByRole('button', { name: /^Срок / }))
    await row.getByRole('button', { name: 'Сохранить правки' }).click()
    const edited = page.getByRole('article', { name: task, exact: true })
    await edited.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Опубликовать выбранные' }).click()
    await page.getByText('Выбранные поручения опубликованы.', { exact: true }).waitFor()
    await edited.getByText('Исходная реплика', { exact: true }).click()
    await edited.getByRole('button', { name: 'Открыть в транскрипте' }).click()
    assert.equal(new URL(page.url()).pathname, firstSource)
    await page.getByText('0:00.000–0:01.040', { exact: true }).waitFor()

    await page.goto('/agendas/new')
    await page.getByRole('textbox', { name: 'Название', exact: true }).fill(agenda)
    await page.getByRole('button', { name: 'Выбрать из прошлых встреч' }).click()
    await page.getByRole('button', { name: 'Добавить: ' + task, exact: true }).click()
    await page.getByRole('button', { name: 'Сохранить повестку' }).click()
    await page.getByText('Повестка сохранена.', { exact: true }).waitFor()
    const savedAgenda = new URL(page.url()).pathname
    assert.match(savedAgenda, /^\/agendas\/[\da-f-]{36}$/)
    await page.reload()
    assert.equal(await page.getByRole('textbox', { name: 'Тема', exact: true }).inputValue(), task)
    const agendaHref = await page.getByRole('link', { name: 'Открыть исходную реплику' }).getAttribute('href')
    assert.ok(agendaHref)
    const agendaSource = new URL(agendaHref, baseURL)
    assert.equal(agendaSource.pathname, firstSource)
    assert.equal(agendaSource.searchParams.get('revisionId'), revision)

    await page.goto(meeting)
    await page.getByRole('button', { name: 'Новая редакция расшифровки' }).click()
    await page.getByRole('textbox', { name: 'Расшифровка', exact: true }).fill('Новая редакция. Теперь обсуждаем договор.')
    await page.getByRole('button', { name: 'Сохранить редакцию' }).click()
    await page.getByRole('listitem').getByText('Новая редакция. Теперь обсуждаем договор.', { exact: true }).waitFor()
    const saved = await page.request.get('/api' + meeting)
    assert.ok(saved.ok())
    const revisionTwo = await saved.json()
    assert.equal(revisionTwo.revision, 2)
    const newSource = await page.getByRole('link', { name: 'Открыть реплику 1', exact: true }).getAttribute('href')
    assert.ok(newSource)
    assert.notEqual(newSource, firstSource)
    assert.equal(decodeURIComponent(newSource.split('/').pop()!).split(':')[0], revisionTwo.sourceRevisionId)

    const participant = await browser.newContext(options)
    const reader = await participant.newPage()
    reader.setDefaultTimeout(15000)
    await reader.goto(savedAgenda)
    assert.equal(await reader.getByRole('textbox', { name: 'Тема', exact: true }).inputValue(), task)
    const popup = participant.waitForEvent('page')
    await reader.getByRole('link', { name: 'Открыть исходную реплику' }).click()
    const source = await popup
    await source.getByText('0:00.000–0:01.040', { exact: true }).waitFor()
    assert.equal(new URL(source.url()).pathname, firstSource)
    assert.equal(await source.locator('.rs-segment-active .rs-segment-text').textContent(), 'Смету к пятнице.')
    await source.getByText('Договор?', { exact: true }).waitFor()
    const evidence = new URL(source.url())
    evidence.searchParams.set('quote', 'к пятнице')
    evidence.searchParams.set('start', '6')
    evidence.searchParams.set('end', '15')
    await source.goto(evidence.href)
    await source.reload()
    assert.equal(await source.locator('.rs-segment-active mark').textContent(), 'к пятнице')
    await reader.goto(meeting)
    await reader.getByText('Новая редакция. Теперь обсуждаем договор.', { exact: true }).waitFor()
    console.log(JSON.stringify({ title, task, meeting, protocol, agenda: savedAgenda, firstSource, newSource, oldEvidence: evidence.href }))
  } finally { await browser.close() }
}

run().catch((error) => { console.error(error.message); process.exitCode = 1 })
