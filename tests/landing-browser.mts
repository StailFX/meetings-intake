import type { Browser, Page } from 'playwright'
import { createRequire } from 'node:module'

export type LandingBrowserEngine = 'chromium' | 'webkit' | 'firefox'

export const LANDING_URL = 'http://127.0.0.1:18865/les'

const playwright: typeof import('playwright') = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || 'playwright',
)

export function runLandingBrowser(
  run: (browser: Browser, engine: LandingBrowserEngine) => Promise<void>,
  options: { allowEngines?: readonly LandingBrowserEngine[] } = {},
): void {
  const allowed = options.allowEngines ?? ['chromium']
  const requested = (process.env.BROWSER || 'chromium') as LandingBrowserEngine
  const engine: LandingBrowserEngine = allowed.includes(requested)
    ? requested
    : (options.allowEngines ? (() => { throw new Error('Unsupported browser ' + requested) })() : 'chromium')

  playwright[engine]
    .launch(engine === 'chromium' ? { channel: 'chrome' } : {})
    .then(async browser => {
      try {
        await run(browser, engine)
      } finally {
        await browser.close()
      }
    })
    .catch(error => {
      console.error(error)
      process.exitCode = 1
    })
}

export function trackUnexpectedLandingRequests(
  page: Page,
  baseUrl: string,
  options: { includeMethod?: boolean; target?: string[] } = {},
): string[] {
  const origin = new URL(baseUrl).origin
  const unexpected = options.target ?? []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.protocol === 'data:' || url.protocol === 'blob:') return
    const isForeign = url.origin !== origin
    const isWrite = request.method() !== 'GET'
    const isUnexpectedApi =
      url.pathname.startsWith('/api/') && !['/api/auth/me', '/api/session'].includes(url.pathname)
    if (isForeign || isWrite || isUnexpectedApi) {
      unexpected.push(options.includeMethod ? `${request.method()} ${url.pathname}` : url.pathname)
    }
  })
  return unexpected
}

export function upcomingLandingDates() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  const addDaysIso = (days: number) => {
    const d = new Date(local.getTime())
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
  }
  const todayIso = addDaysIso(0)
  const wedDelta = (3 - local.getUTCDay() + 7) % 7 || 7
  const wedIso = addDaysIso(wedDelta)
  const thuIso = addDaysIso(wedDelta + 1)
  const ruDayMonth = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    })
  return { todayIso, addDaysIso, wedIso, thuIso, ruDayMonth }
}
