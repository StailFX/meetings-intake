const DEVELOP_SESSION_BUILD = String(Date.now())

export function resolveRemoteUrl(url: string, retryToken = 0): string {
  const remote = new URL(url, window.location.origin)
  const trusted =
    remote.protocol === 'https:' &&
    !remote.username &&
    !remote.password &&
    !remote.port &&
    !remote.hash
  const moduleName = /^\/meetings-(board|protocol|followup)\/develop\/index\.js$/.exec(remote.pathname)?.[1]
  if (trusted && moduleName && !remote.searchParams.has('build')) {
    remote.searchParams.set('build', retryToken > 0 ? `${DEVELOP_SESSION_BUILD}.${retryToken}` : DEVELOP_SESSION_BUILD)
  } else if (retryToken > 0) {
    remote.searchParams.set('retry', `${DEVELOP_SESSION_BUILD}.${retryToken}`)
  }
  return remote.href
}

export function prefetchRemoteModule(url: string): void {
  const system = window.System
  if (!system || typeof system.import !== 'function') return
  try {
    void system.import(resolveRemoteUrl(url)).catch(() => {})
  } catch {
    // Prefetch is opportunistic and must not affect the active shell.
  }
}
