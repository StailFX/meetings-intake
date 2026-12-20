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
  const mod = await loadMeetingApi()
  return mod.getMeeting(id, revision)
}

export async function getSegment(meetingId: string, segmentId: string) {
  const mod = await loadMeetingApi()
  return mod.getSegment(meetingId, segmentId)
}

export async function listMeetings() {
  const mod = await loadMeetingApi()
  return mod.listMeetings()
}

export default { default: Screen }

let root: Root | undefined
let mountGeneration = 0

type VirtualModuleConfig = {
  getConfigValue?: (key: string) => unknown
  getFeatureValue?: (app: string, key: string, fallback?: unknown) => unknown
  getFeatures?: (app: string) => Record<string, unknown> | undefined
  getNavigationValue?: (key: string) => unknown
}

async function loadFire(): Promise<VirtualModuleConfig | undefined> {
  if (!window.System) return
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      window.System.import<VirtualModuleConfig>('https://brojs.ru/virtual-module.js'),
      new Promise<undefined>(resolve => { timer = setTimeout(() => resolve(undefined), 3000) }),
    ])
  } catch {
    return undefined
  } finally {
    clearTimeout(timer)
  }
}

function lesPath(config?: VirtualModuleConfig): string {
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
      navigationBase: config?.getNavigationValue?.('meetings-intake.main'),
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
