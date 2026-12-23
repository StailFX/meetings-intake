import { DEFAULT_FEATURE_FLAGS, getEffectiveFeatureFlags, type FeatureFlags } from '../releaseRuntime'

export const ROLE_KEY = 'replica.shell.actor.v1'
export const DEFAULT_ROLES = ['Редактор', 'Анна', 'Олег'] as const

export type WorkspaceState = {
  actor: string
  roles: string[]
  toast: string
  seeding: boolean
  flags: FeatureFlags
}

export function readStoredActor(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      return sessionStorage.getItem(ROLE_KEY) || 'Анна'
    }
  } catch {
    /* ignore storage restrictions */
  }
  return 'Анна'
}

function normalizeRoleName(value: string): string {
  return value.trim().toLocaleLowerCase('ru')
}

export function dedupeRoles(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const normalized: string[] = []
  for (const role of values) {
    const trimmed = role.trim()
    const key = normalizeRoleName(trimmed)
    if (trimmed && !seen.has(key)) {
      seen.add(key)
      normalized.push(trimmed)
    }
  }
  return normalized.length ? normalized : [...DEFAULT_ROLES]
}

export function canonicalActor(actor: string, roles: readonly string[]): string {
  const key = normalizeRoleName(actor)
  if (!key) return actor
  return roles.find((role) => normalizeRoleName(role) === key) ?? actor
}

export function createInitialWorkspaceState(overrides: Partial<WorkspaceState> = {}): WorkspaceState {
  const defaultFlags =
    typeof getEffectiveFeatureFlags === 'function'
      ? getEffectiveFeatureFlags()
      : { ...DEFAULT_FEATURE_FLAGS }
  const roles = overrides.roles ? dedupeRoles(overrides.roles) : [...DEFAULT_ROLES]
  const rawActor = overrides.actor ?? readStoredActor()

  return {
    actor: canonicalActor(rawActor, roles),
    roles,
    toast: overrides.toast ?? '',
    seeding: overrides.seeding ?? false,
    flags: overrides.flags ? { ...defaultFlags, ...overrides.flags } : defaultFlags,
  }
}
