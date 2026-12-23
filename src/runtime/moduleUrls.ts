export const CDN = 'https://static.brojs.ru'

const SAFE_VERSION_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/

export type RemoteApp = 'protocol' | 'board' | 'followup'

export const REMOTE_APP_NAMES: Record<RemoteApp, string> = {
  protocol: 'meetings-protocol',
  board: 'meetings-board',
  followup: 'meetings-followup',
}

export function defaultModuleUrls(): Record<RemoteApp, string> {
  const url = (app: RemoteApp) => `${CDN}/${REMOTE_APP_NAMES[app]}/develop/index.js`
  return { protocol: url('protocol'), board: url('board'), followup: url('followup') }
}

function isSafeVersion(value: unknown): value is string {
  return typeof value === 'string' && SAFE_VERSION_RE.test(value) && !value.includes('..')
}

export function validateModuleUrl(app: RemoteApp, value: unknown): string | undefined {
  if (typeof value !== 'string' || !value || value.trim() !== value || /[\s\r\n]/.test(value)) return
  const local = `/modules/${app}/`
  if (value === local + 'index.js') return value
  if (value.startsWith(local)) {
    if (!value.endsWith('/index.js')) return
    const version = value.slice(local.length, -'/index.js'.length)
    return isSafeVersion(version) ? value : undefined
  }
  if (value.startsWith('/') || value.includes('..')) return
  try {
    const parsed = new URL(value)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || parsed.search || parsed.hash) {
      return
    }
    const prefix = `/${REMOTE_APP_NAMES[app]}/`
    if (!parsed.pathname.startsWith(prefix) || !parsed.pathname.endsWith('/index.js')) return
    const version = parsed.pathname.slice(prefix.length, -'/index.js'.length)
    if (!isSafeVersion(version)) return
    return `${parsed.origin}${parsed.pathname}` === value ? value : undefined
  } catch {
    return
  }
}
