import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function testRetry() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ baseURL: process.env.F4_TEST_URL || 'http://127.0.0.1:18677' })
    let requests = 0
    await page.route(url => new URL(url).pathname === '/modules/board/index.js', route => {
      requests++
      return requests === 1 ? route.fulfill({ status: 503 }) : route.continue()
    })
    await page.goto('/board')
    await page.getByRole('alert').getByRole('button', { name: 'Повторить загрузку' }).click()
    await page.getByRole('heading', { name: 'Доска поручений', exact: true }).waitFor()
    assert.equal(requests, 2)
  } finally { await browser.close() }
}
testRetry().catch(error => { console.error(error.message); process.exitCode = 1 })
