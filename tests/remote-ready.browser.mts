import type { Browser } from 'playwright'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium }: typeof import('playwright') = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function test(browser: Browser) {
  const server = await (await import('vite')).createServer({ server: { host: '127.0.0.1', port: 18590 } })
  await server.listen()
  try {
    const page = await browser.newPage()
    const pageErrors: string[] = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.setDefaultTimeout(5000)
    await page.clock.install()
    await page.route('**/fixture', async route => route.fulfill({
      contentType: 'text/html',
      body: await server.transformIndexHtml('/fixture.html', `<div id="app"></div><script type="module">
        import React from 'react'
        import { createRoot } from 'react-dom/client'
        import { RemoteSlot } from '/src/RemoteSlot.tsx'
        window.System = { import: async url => ({
          contractVersion: 1,
          mount(node) {
            window.loadedUrl = url
            if (!url.includes('/empty/')) node.innerHTML = '<div role="status" aria-busy="true">Pending</div>'
            window.finish = () => { node.innerHTML = '<p>Ready</p>' }
            return { unmount() {} }
          }
        }) }
        const root = createRoot(document.getElementById('app'))
        window.openModule = (version, name = 'protocol') => root.render(React.createElement(RemoteSlot, {
          url: 'https://static.brojs.ru/meetings-' + name + '/' + version + '/index.js',
          title: 'Protocol', mountKey: name + version, context: {}
        }))
        window.openModule('develop')
      </script>`),
    }))
    await page.goto(server.resolvedUrls!.local[0] + 'fixture')
    await page.waitForFunction(() => window.loadedUrl)
    assert.match(await page.evaluate(() => window.loadedUrl), /develop\/index\.js\?build=\d+$/)
    assert.equal(await page.getByText('Pending').isVisible(), false)
    await page.locator('.rs-loading').waitFor()
    await page.evaluate(() => window.finish())
    await page.getByText('Ready').waitFor()
    for (const name of ['board', 'followup']) {
      await page.evaluate(name => window.openModule('develop', name), name)
      await page.waitForFunction(name => window.loadedUrl.includes('meetings-' + name + '/'), name)
      assert.match(await page.evaluate(() => window.loadedUrl), /develop\/index\.js\?build=\d+$/)
    }
    await page.evaluate(() => window.openModule('v1.0.0'))
    await page.waitForFunction(() => window.loadedUrl.includes('v1.0.0'))
    assert.equal(await page.evaluate(() => window.loadedUrl), 'https://static.brojs.ru/meetings-protocol/v1.0.0/index.js')
    await page.evaluate(() => window.finish())
    await page.getByText('Ready').waitFor()
    await page.evaluate(() => window.openModule('empty'))
    await page.waitForFunction(() => window.loadedUrl.includes('/empty/'))
    await page.clock.fastForward(11000)
    await page.getByRole('alert').getByRole('button', { name: 'Повторить загрузку' }).click()
    await page.locator('.rs-loading').waitFor()
    await page.evaluate(() => window.finish())
    await page.getByText('Ready').waitFor()
    assert.deepEqual(pageErrors, [])
    console.log('Remote readiness and pinned URLs passed')
  } finally { await server.close() }
}

chromium.launch({ channel: 'chrome' }).then(async browser => {
  try { await test(browser) } finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
