import type { ApiServices, Identity } from '../../../apiClient'
import { configuredApp, configuredModuleUrls, routeHref, sandbox, type FeatureFlags } from '../../../releaseRuntime'
import type { ParsedRoute, RemoteSlotConfig, ShellBilling } from './types'

export function resolveShellModuleUrls(useCdnRemotes: boolean) {
  return {
    protocol: useCdnRemotes
      ? configuredModuleUrls.protocol
      : import.meta.env.VITE_PROTOCOL_MODULE_URL || '/modules/protocol/index.js',
    board: useCdnRemotes
      ? configuredModuleUrls.board
      : import.meta.env.VITE_BOARD_MODULE_URL || '/modules/board/index.js',
    followup: useCdnRemotes
      ? configuredModuleUrls.followup
      : import.meta.env.VITE_FOLLOWUP_MODULE_URL || '/modules/followup/index.js',
  }
}

export function buildRemoteSlotConfig({
  target,
  search,
  hashMode,
  account,
  hostAuth,
  moduleUrls,
  apiBaseUrl,
  actor,
  billing,
  forwardedFlags,
  followupEnabled,
  navigate,
  services,
}: {
  target: ParsedRoute
  search: string
  hashMode: boolean
  account: Identity | null
  hostAuth: Record<string, unknown>
  moduleUrls: { protocol: string; board: string; followup: string }
  apiBaseUrl: string
  actor: string
  billing?: ShellBilling
  forwardedFlags: FeatureFlags
  followupEnabled: boolean
  navigate: (path: string) => void
  services: ApiServices
}): RemoteSlotConfig | null {
  const basePath = hashMode ? routeHref('') : '/'
  const teamScope = account?.team.id ?? 'legacy'
  const common = {
    ...hostAuth,
    basePath,
    apiBaseUrl,
    sandbox: Boolean(sandbox),
    embedded: true,
    flags: forwardedFlags,
    appConfig: configuredApp,
    navigate,
    services,
  }

  if (target.section === 'protocol' && !sandbox) {
    return {
      cacheSlot: 'protocol',
      url: moduleUrls.protocol,
      title: 'Протокол встречи',
      mountKey: `protocol:${teamScope}:${target.route}`,
      context: { ...common, route: target.route, registryOnly: true, onChanged: services.notify },
    }
  }
  if (target.section === 'board') {
    return {
      cacheSlot: 'board',
      url: moduleUrls.board,
      title: 'Доска поручений',
      mountKey: `board:${teamScope}:${target.route}:${actor}`,
      context: { ...common, route: target.route, actor },
    }
  }
  if (target.section === 'followup' && followupEnabled) {
    return {
      cacheSlot: 'followup',
      url: moduleUrls.followup,
      title: 'Сводка',
      mountKey: `followup:${teamScope}:${billing?.plan ?? 'default'}:${billing?.monthlyRunsUsed ?? ''}:${billing?.monthlyRunsLimit ?? ''}${search}`,
      context: { ...common, route: search ? `${target.route}${search}` : target.route, actor, ...(billing ? { billing } : {}) },
    }
  }
  return null
}
