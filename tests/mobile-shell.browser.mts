// Mobile shell: no horizontal scroll, sidebar becomes a top bar at <= 900px.
// Run against a dev server: F4_TEST_URL=http://localhost:5173 node tests/mobile-shell.browser.mts
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.F4_TEST_URL || 'http://127.0.0.1:5173'
const tag = process.env.SCREENSHOT_TAG
const routes = [
  ['/meetings?sandbox=1', 'Встречи'],
  ['/agendas?sandbox=1', 'Повестки встреч'],
  ['/sources?sandbox=1', 'Реплики встреч'],
  ['/protocols?sandbox=1', 'Протокол встречи'],
  ['/board?sandbox=1', 'Доска поручений'],
] as const
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  let fail = 0
  for (const w of [320, 360, 390, 768, 900, 1440]) {
    const page = await browser.newPage({ viewport: { width: w, height: 800 } })
    for (const [route, heading] of routes) {
      await page.goto(base + route + '#' + route.split('?')[0])
      await page.getByRole('heading', { name: heading, exact: true }).waitFor()
      const m = await page.evaluate(() => {
        const d = document.documentElement, side = document.querySelector('.rs-side'), top = document.querySelector('.rs-top'), shell = document.querySelector('.rs-shell')
        const over = [...document.querySelectorAll('.rs-main *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > d.clientWidth + 1 && !e.closest('.rs-nav-list') }).length
        return { over, bsw: document.body.scrollWidth, sw: d.scrollWidth, cw: d.clientWidth, shell: shell && getComputedStyle(shell).display, sideW: side && Math.round(side.getBoundingClientRect().width), top: top && getComputedStyle(top).display }
      })
      // Desktop reserves a scrollbar gutter even with overlay scrollbars.
      const fits = w <= 900 ? m.sw === m.cw && m.bsw === m.cw : m.sw <= m.cw && m.bsw <= m.cw
      const ok = fits && m.over === 0 &&
        (w <= 900 ? m.shell === 'block' && m.top === 'none' && m.sideW !== null && m.sideW === m.cw
          : m.shell === 'grid' && m.top === 'flex' && m.sideW !== null && m.sideW < m.cw)
      if (!ok) fail++
      console.log(w, route, JSON.stringify(m), ok ? 'OK' : 'FAIL')
      if (tag && w === 390 && route.startsWith('/meetings') && process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/intake-390-${tag}.png`, fullPage: true })
      if (tag && w === 390 && route.startsWith('/agendas') && process.env.OUT) await page.screenshot({ path: `${process.env.OUT}/intake-390-agenda-${tag}.png`, fullPage: true })
    }
    await page.close()
  }
  await browser.close(); process.exitCode = fail ? 1 : 0
})()
