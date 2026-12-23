import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { DEFAULT_FEATURE_FLAGS, type FeatureFlags } from '../releaseRuntime'
import {
  DEFAULT_ROLES,
  ROLE_KEY,
  canonicalActor,
  createInitialWorkspaceState,
  dedupeRoles,
  readStoredActor,
  type WorkspaceState,
} from './workspaceHelpers'

export { DEFAULT_ROLES, ROLE_KEY, createInitialWorkspaceState, readStoredActor, type WorkspaceState }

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
      state.actor = canonicalActor(action.payload, state.roles)
    },
    setRoles(state, action: PayloadAction<string[]>) {
      state.roles = dedupeRoles(action.payload)
      state.actor = canonicalActor(state.actor, state.roles)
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
