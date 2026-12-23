import {
  FIRE_VIRTUAL_MODULE_URL,
  unwrapVirtualModule,
  type BrojsVirtualModule,
} from '@replica/ui/runtime'

export async function loadFire(): Promise<BrojsVirtualModule | undefined> {
  if (!window.System) return
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const loading = window.System
      .import<unknown>(FIRE_VIRTUAL_MODULE_URL)
      .catch(() => undefined)
    const loaded = await Promise.race([
      loading,
      new Promise<undefined>(resolve => { timer = setTimeout(() => resolve(undefined), 3000) }),
    ])
    return unwrapVirtualModule(loaded)
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
  }
}

export function lesPath(config?: BrojsVirtualModule): string {
  for (const key of ['les.main', 'Les.main']) {
    const path = config?.getNavigationValue?.(key)
    if (typeof path === 'string' && /^\/[a-zA-Z0-9_-]+\/?$/.test(path) && !/^\/meetings-intake\/?$/i.test(path)) {
      return path
    }
  }
  return '/les'
}
