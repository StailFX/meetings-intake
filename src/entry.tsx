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
  resolveConfiguredModuleUrl,
  resolveFeatureFlags,
  resolveRemoteVersion,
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

function readFeature(config: VirtualModuleConfig | undefined, app: string, key: string): unknown {
  const direct = config?.getFeatureValue?.(app, key)
  if (direct !== undefined) return direct
  return config?.getFeatures?.(app)?.[key]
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

  // Les is the sole source of child module URLs for hosted mounts. Standalone
  // mounts retain their Fire, query, and BroJS resolution behavior below.
  let settings: ReleaseOptions
  if (host) {
    settings = withHostedSettings({
      local: false,
      brojs: true,
      apiBaseUrl: host.apiBaseUrl,
      moduleUrls: host.moduleUrls,
      featureFlags: host.featureFlags,
    }, host)
  } else {
    const brojs = isBrojsHost(location)
    const local = isSandboxRequested(location)
    let config: VirtualModuleConfig | undefined
    if ((brojs || local) && window.System) {
      // Fire.app installs this exact public virtual module before mounting the app.
      config = await window.System.import<VirtualModuleConfig>(
        'https://brojs.ru/virtual-module.js',
      ).catch(() => undefined)
    }
    if (generation !== mountGeneration) return
    const brojsGlobal = (window as Window & { __brojs__?: unknown }).__brojs__
    const boardFeature = readFeature(config, 'meetings-intake', 'boardVersion')
    const protocolFeature = readFeature(config, 'meetings-intake', 'protocolVersion')
    const followupFeature = readFeature(config, 'meetings-intake', 'followupVersion')
    const apiBaseUrl = resolveConfiguredApiBaseUrl(
      config?.getConfigValue?.('meetings-intake.api'),
      location,
      brojsGlobal,
    )
    const navigationBase = config?.getNavigationValue?.('meetings-intake.main')
    const moduleUrls = {
      protocol: resolveConfiguredModuleUrl('protocol', {
        search: location.search,
        feature: protocolFeature,
        configUrl: config?.getConfigValue?.('meetings-intake.module.protocol'),
        brojsGlobal,
      }),
      board: resolveConfiguredModuleUrl('board', {
        search: location.search,
        feature: boardFeature,
        configUrl: config?.getConfigValue?.('meetings-intake.module.board'),
        brojsGlobal,
      }),
      followup: resolveConfiguredModuleUrl('followup', {
        search: location.search,
        feature: followupFeature,
        configUrl: config?.getConfigValue?.('meetings-intake.module.followup'),
        brojsGlobal,
      }),
    }
    const featureFlags = resolveFeatureFlags({
      search: location.search,
      config,
      brojsGlobal,
    })
    settings = {
      local,
      brojs,
      apiBaseUrl,
      navigationBase,
      boardVersion: resolveRemoteVersion('boardVersion', {
        search: location.search,
        feature: boardFeature,
        brojsGlobal,
      }),
      protocolVersion: resolveRemoteVersion('protocolVersion', {
        search: location.search,
        feature: protocolFeature,
        brojsGlobal,
      }),
      followupVersion: resolveRemoteVersion('followupVersion', {
        search: location.search,
        feature: followupFeature,
        brojsGlobal,
      }),
      moduleUrls,
      featureFlags,
    }
  }
  if (generation !== mountGeneration) return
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
