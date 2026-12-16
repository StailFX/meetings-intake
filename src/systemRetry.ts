const ASSET_CHUNK_RE = /\/assets\/[^/?#]+\.js(?:$|[?#])/

export function evictFailedSystemChunk(error: unknown) {
  const system = typeof window !== 'undefined' ? window.System : undefined
  if (!system || typeof system.delete !== 'function') return
  const message = error instanceof Error ? error.message : String(error)
  const urls = new Set<string>()
  const failed = /(?:Error loading|,\s*loading|Module)\s+(https?:\/\/[^\s)]+)/.exec(message)?.[1]
  if (failed) urls.add(failed)
  const parent = /\bfrom\s+(https?:\/\/[^\s)]+)/.exec(message)?.[1]
  if (parent && ASSET_CHUNK_RE.test(parent)) urls.add(parent)
  for (const url of urls) {
    try {
      system.delete(system.resolve?.(url) ?? url)
    } catch {
      /* ignore cache eviction errors */
    }
  }
}
