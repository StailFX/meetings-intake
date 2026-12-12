import { configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux'
import {
  createInitialWorkspaceState,
  workspaceReducer,
  type WorkspaceState,
} from './workspaceSlice'

export function createWorkspaceStore(preloaded?: Partial<WorkspaceState>) {
  return configureStore({
    reducer: {
      workspace: workspaceReducer,
    },
    preloadedState: {
      workspace: createInitialWorkspaceState(preloaded),
    },
  })
}

export type WorkspaceStore = ReturnType<typeof createWorkspaceStore>
export type RootState = ReturnType<WorkspaceStore['getState']>
export type AppDispatch = WorkspaceStore['dispatch']

export const useWorkspaceDispatch: () => AppDispatch = useDispatch
export const useWorkspaceSelector: TypedUseSelectorHook<RootState> = useSelector

export {
  DEFAULT_ROLES,
  ROLE_KEY,
  createInitialWorkspaceState,
  readStoredActor,
  selectActor,
  selectFlags,
  selectRoles,
  selectSeeding,
  selectToast,
  selectWorkspace,
  setActor,
  setFlags,
  setRoles,
  setSeeding,
  setToast,
  workspaceReducer,
  workspaceSlice,
  type WorkspaceState,
} from './workspaceSlice'
