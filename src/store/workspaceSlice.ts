import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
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

export function createInitialWorkspaceState(overrides: Partial<WorkspaceState> = {}): WorkspaceState {
  const defaultFlags =
    typeof getEffectiveFeatureFlags === 'function'
      ? getEffectiveFeatureFlags()
      : { ...DEFAULT_FEATURE_FLAGS }

  return {
    actor: overrides.actor ?? readStoredActor(),
    roles: overrides.roles ? [...overrides.roles] : [...DEFAULT_ROLES],
    toast: overrides.toast ?? '',
    seeding: overrides.seeding ?? false,
    flags: overrides.flags ? { ...defaultFlags, ...overrides.flags } : defaultFlags,
  }
}

const initialState: WorkspaceState = {
  actor: 'Анна',
  roles: [...DEFAULT_ROLES],
  toast: '',
  seeding: false,
  flags: { ...DEFAULT_FEATURE_FLAGS },
}

export const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setActor(state, action: PayloadAction<string>) {
      state.actor = action.payload
    },
    setRoles(state, action: PayloadAction<string[]>) {
      const seen = new Set<string>()
      const normalized: string[] = []
      for (const role of action.payload) {
        const trimmed = role.trim()
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed)
          normalized.push(trimmed)
        }
      }
      state.roles = normalized.length ? normalized : [...DEFAULT_ROLES]
    },
    setToast(state, action: PayloadAction<string>) {
      state.toast = action.payload
    },
    setSeeding(state, action: PayloadAction<boolean>) {
      state.seeding = action.payload
    },
    setFlags(state, action: PayloadAction<Partial<FeatureFlags>>) {
      state.flags = { ...state.flags, ...action.payload }
    },
  },
})

export const { setActor, setRoles, setToast, setSeeding, setFlags } = workspaceSlice.actions
export const workspaceReducer = workspaceSlice.reducer

type WorkspaceSliceHolder = { workspace: WorkspaceState }

export const selectWorkspace = (state: WorkspaceSliceHolder): WorkspaceState => state.workspace
export const selectActor = (state: WorkspaceSliceHolder): string => state.workspace.actor
export const selectRoles = (state: WorkspaceSliceHolder): string[] => state.workspace.roles
export const selectToast = (state: WorkspaceSliceHolder): string => state.workspace.toast
export const selectSeeding = (state: WorkspaceSliceHolder): boolean => state.workspace.seeding
export const selectFlags = (state: WorkspaceSliceHolder): FeatureFlags => state.workspace.flags
