import {
  FIRE_VIRTUAL_MODULE_URL,
  unwrapVirtualModule,
  type BrojsVirtualModule,
} from '@replica/ui/runtime'
import type { ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import Screen from './Screen'
import { evictFailedSystemChunk } from './systemRetry'
import { IntakeEmotionProvider } from './theme'
import {
  configureRelease,
  isBrojsHost,
  isSandboxRequested,
  resolveConfiguredApiBaseUrl,
  resolveFeatureFlags,
  withHostedSettings,
  type HostedSettings,
  type ReleaseOptions,
} from './releaseRuntime'

function loadMeetingApi() {
  return import('./meetingApi').catch(error => {
    evictFailedSystemChunk(error)
    throw error
  })
}

export async function getMeeting(id: string, revision?: string) {
  return (await loadMeetingApi()).getMeeting(id, revision)
}

export async function getSegment(meetingId: string, segmentId: string) {
  return (await loadMeetingApi()).getSegment(meetingId, segmentId)
}

export async function listMeetings() {
  return (await loadMeetingApi()).listMeetings()
}

export default { default: Screen }

let root: Root | undefined
let mountGeneration = 0

async function loadFire(): Promise<BrojsVirtualModule | undefined> {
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

function lesPath(config?: BrojsVirtualModule): string {
  for (const key of ['les.main', 'Les.main']) {
    const path = config?.getNavigationValue?.(key)
    if (typeof path === 'string' && /^\/[a-zA-Z0-9_-]+\/?$/.test(path) && !/^\/meetings-intake\/?$/i.test(path)) {
      return path
    }
  }
  return '/les'
}

export async function mount(Component: ComponentType, element: HTMLElement) {
  return renderWorkspace(Component, element)
}

export async function mountHosted(element: HTMLElement, settings: HostedSettings = {}) {
  return renderWorkspace(Screen, element, settings)
}

async function renderWorkspace(Component: ComponentType, element: HTMLElement, host?: HostedSettings) {
  unmount()
  const generation = mountGeneration
  let settings: ReleaseOptions
  if (host) {
    settings = withHostedSettings({ local: isSandboxRequested(location) }, host)
  } else {
    const brojs = isBrojsHost(location)
    const local = isSandboxRequested(location)
    const config = brojs || local ? await loadFire() : undefined
    if (generation !== mountGeneration) return
    if (brojs && /^\/meetings-intake\/?$/i.test(location.pathname)) {
      location.replace(lesPath(config) + location.search + location.hash)
      return
    }
    const brojsGlobal = (window as Window & { __brojs__?: unknown }).__brojs__
    settings = {
      local,
      brojs,
      apiBaseUrl: resolveConfiguredApiBaseUrl(config?.getConfigValue?.('meetings-intake.api'), location, brojsGlobal),
      featureFlags: resolveFeatureFlags({ search: location.search, config, brojsGlobal }),
    }
  }
  configureRelease(settings)
  // Remote modules bundle their own React and can restart the useId counter.
  root = createRoot(element, { identifierPrefix: 'replica-shell-' })
  root.render(
    Component === Screen ? <Screen /> : <IntakeEmotionProvider><Component /></IntakeEmotionProvider>,
  )
}

export function unmount() {
  mountGeneration++
  root?.unmount()
  root = undefined
}
