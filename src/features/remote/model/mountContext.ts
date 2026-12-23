import type { RemoteWarmEntry, WarmTarget } from './types'
import { createVisibilityAwareServices } from './visibilityServices'
import { notifyEntry } from './warmCache'

export function buildMountContext(
  context: Record<string, unknown>,
  entry: RemoteWarmEntry,
  warmTarget?: WarmTarget,
): Record<string, unknown> {
  const { controller, activity } = entry
  const mountContext: Record<string, unknown> = { ...context, signal: controller.signal }
  if (warmTarget && 'services' in context) {
    mountContext.services = createVisibilityAwareServices(context.services, activity, controller.signal)
  }
  if (typeof context.navigate === 'function') {
    mountContext.navigate = (...args: unknown[]) =>
      !entry.attached || controller.signal.aborted ? undefined : entry.callbacks.navigate?.(...args)
  }
  if (typeof context.onUnauthorized === 'function') {
    mountContext.onUnauthorized = (...args: unknown[]) =>
      controller.signal.aborted ? undefined : entry.callbacks.onUnauthorized?.(...args)
  }
  if (typeof context.onChanged === 'function') {
    mountContext.onChanged = (...args: unknown[]) =>
      !entry.attached || controller.signal.aborted ? undefined : entry.callbacks.onChanged?.(...args)
  }
  return mountContext
}

export function observeEntryContent(
  entry: RemoteWarmEntry,
  armDeadline: () => void,
  clearDeadline: () => void,
) {
  // Keep one loader visible until initial content or an error commits.
  const { outlet, controller } = entry
  const signal = controller.signal
  const observer = new MutationObserver(checkContent)
  armDeadline()

  function dispose() {
    observer.disconnect()
    clearDeadline()
    signal.removeEventListener('abort', dispose)
  }

  function checkContent() {
    if (outlet.hasChildNodes() && !outlet.querySelector('[role="status"][aria-busy="true"], .rb-skeleton-grid')) {
      dispose()
      if (signal.aborted) return
      entry.ready = true
      if (!entry.attached) entry.activity.active = false
      notifyEntry(entry)
    }
  }

  signal.addEventListener('abort', dispose, { once: true })
  observer.observe(outlet, { childList: true, subtree: true, attributeFilter: ['aria-busy', 'class', 'role'] })
  checkContent()
}

export function isReducedMotion(): boolean {
  return (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
