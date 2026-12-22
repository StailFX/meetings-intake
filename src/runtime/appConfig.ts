import type { FeatureFlags } from './featureFlags'
import type { HostLocation, RemoteApp } from './urlValidation'

export type AppConfig = {
  workspaceName?: string
  defaultTimezone?: string
  defaultProvider?: 'deterministic' | 'gigachat'
  freeLimit?: number
  teamLimit?: number
  teamPrice?: number
  upcomingDays?: number
}

export type ReleaseOptions = {
  local?: boolean
  brojs?: boolean
  apiBaseUrl?: unknown
  moduleUrls?: Partial<Record<RemoteApp, unknown>>
  appConfig?: AppConfig
  featureFlags?: Partial<FeatureFlags>
}

export type HostedSettings = {
  apiBaseUrl?: string
  moduleUrls?: Partial<Record<RemoteApp, string>>
  appConfig?: AppConfig
  featureFlags?: Partial<FeatureFlags>
}

export function getWindowLocation(): HostLocation | undefined {
  return typeof window !== 'undefined' ? window.location : undefined
}

export function getWindowBrojsGlobal(): unknown {
  return typeof window !== 'undefined'
    ? (window as Window & { __brojs__?: unknown }).__brojs__
    : undefined
}
