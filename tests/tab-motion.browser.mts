import type { Page } from 'playwright'
// PLAYWRIGHT_MODULE=/absolute/path/to/playwright node tests/tab-motion.browser.mts
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function test(page: Page, base: string, width: number, reduced: boolean) {
  await page.setViewportSize({ width, height: 820 })
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  await page.goto(base + 'meetings?sandbox=1#/meetings')
  const text = page.getByRole('tab', { name: 'Текст' })
  const file = page.getByRole('tab', { name: 'Файл' })
  const transcript = page.getByRole('textbox', { name: /Расшифровка/ })
  await transcript.fill('Анна: Обсудим запуск')
  await page.evaluate(() => {
    window.motion = []
    window.sections = []
    for (const type of ['transitionrun', 'animationstart']) {
      document.addEventListener(type, (event: Event) => {
        const e = event as AnimationEvent & TransitionEvent
        const target = e.target as Element | null
        if (e.animationName?.includes('fade-out') && e.pseudoElement === '::view-transition-old(replica-section)') {
          const stage = document.querySelector('.rs-stage')
          if (stage) window.sections.push(getComputedStyle(stage).viewTransitionName)
        }
        if (target?.matches('.rs-stage, .rs-nav-marker, [role=tabpanel], [role=tablist]')) {
          const targetName = target.getAttribute('role') || (target.matches('.rs-stage') ? 'rs-stage' : 'rs-nav-marker')
          window.motion.push([targetName, e.propertyName || 'entry'])
        }
      })
    }
  })
  await text.press('ArrowRight')
  assert.equal(await file.getAttribute('aria-selected'), 'true')
  assert.ok(await file.evaluate(e => e === document.activeElement))
  const settle = () => page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    await Promise.allSettled(document.getAnimations().filter(a => {
      const effect = a.effect
      return effect ? effect.getTiming().iterations !== Infinity : false
    }).map(a => a.finished))
  })
  await settle()
  const check = async (target: string, property: string) => assert.equal(
    await page.evaluate(([t, p]) => window.motion.some(([name, prop]) => name === t && prop === p), [target, property]),
    !reduced, target + ' ' + property)
  await check('tabpanel', 'entry')
  await check('tablist', 'transform')
  await file.press('Home')
  assert.equal(await transcript.inputValue(), 'Анна: Обсудим запуск')
  await page.evaluate(() => { window.motion = [] })
  await page.getByRole('link', { name: 'Повестка', exact: true }).click()
  await page.getByRole('heading', { name: 'Повестки встреч', exact: true }).waitFor()
  await settle()
  await check('rs-stage', 'entry')
  await check('rs-nav-marker', 'transform')
  assert.deepEqual(await page.evaluate(() => window.sections), [], 'no ghost view-transition overlap on stage')
  const layers = await page.evaluate(() => {
    const marker = getComputedStyle(document.querySelector('.rs-nav-marker')!)
    const item = getComputedStyle(document.querySelector('.rs-nav-on')!)
    const stage = getComputedStyle(document.querySelector('.rs-stage')!)
    return { markerZ: Number(marker.zIndex), itemZ: Number(item.zIndex), stageTransform: stage.transform }
  })
  assert.ok(layers.markerZ < layers.itemZ, 'nav marker must stay behind nav item text')
  assert.equal(layers.stageTransform, 'none', 'stage must never use transform (keeps fixed overlays intact)')
  await page.getByRole('link', { name: 'Реплики', exact: true }).click()
  await page.waitForURL(/#\/sources$/)
  await page.goBack()
  await page.getByRole('heading', { name: 'Повестки встреч', exact: true }).waitFor()
  await settle()
  await page.waitForFunction(() => {
    const active = document.querySelector('.rs-nav-on')!.getBoundingClientRect()
    const marker = document.querySelector('.rs-nav-marker')!.getBoundingClientRect()
    return active.left >= 0 && active.right <= innerWidth &&
      (['left','width','top','height'] as const).every(k => Math.abs(active[k] - marker[k]) < 1)
  })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  // Skip the first transition before the browser has taken its initial snapshot.
  await page.evaluate(() => {
    ;(document.querySelector('.rs-nav-item[href$="/sources"]') as HTMLElement).click()
    ;(document.querySelector('.rs-nav-item[href$="/meetings"]') as HTMLElement).click()
  })
  await page.waitForURL(/#\/meetings$/)
  await transcript.waitFor()
  await settle()
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-replica-switch'))
  assert.match(page.url(), /#\/meetings$/)
}
;(async () => {
  const server = await (await import('vite')).createServer({ server: { host: '127.0.0.1', port: 18595 } })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const base = server.resolvedUrls!.local[0]
    const errors: string[] = []
    for (const width of [1440, 768, 390, 320]) {
      for (const reduced of [false, true]) {
        const page = await browser.newPage()
        page.on('pageerror', e => errors.push(e.message))
        await test(page, base, width, reduced)
        await page.close()
      }
    }
    assert.deepEqual(errors, [])
    console.log('Navigation, import, keyboard, back and reduced motion passed')
  } finally {
    await browser.close()
    await server.close()
  }
})()
