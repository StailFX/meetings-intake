import { useContext, useMemo } from 'react'
import { Provider, ReactReduxContext } from 'react-redux'
import { ShellContent } from './features/shell/components/ShellContent'
import {
  ShellLayout as _ShellLayout,
  Sidebar as _Sidebar,
  TopBar as _TopBar,
} from './features/shell/styles/layout'
import {
  DisabledSectionCard as _DisabledSectionCard,
  ToastBanner as _ToastBanner,
} from './features/shell/styles/stageCards'
import { StageContainer as _StageContainer } from './features/shell/styles/stageMotion'
import { useSession, type SessionControl } from './GuestAccess'
import { getEffectiveApiBaseUrl, getEffectiveFeatureFlags } from './releaseRuntime'
import { createWorkspaceStore, selectFlags, useWorkspaceSelector } from './store'

export const ShellLayout = _ShellLayout
export const Sidebar = _Sidebar
export const TopBar = _TopBar
export const StageContainer = _StageContainer
export const DisabledSectionCard = _DisabledSectionCard
export const ToastBanner = _ToastBanner

function ShellWithOwnSession() {
  const flags = useWorkspaceSelector(selectFlags)
  const sessionControl = useSession(flags.auth, getEffectiveApiBaseUrl())
  return <ShellContent sessionControl={sessionControl} />
}

export default function Shell({ sessionControl }: { sessionControl?: SessionControl } = {}) {
  const reduxContext = useContext(ReactReduxContext)
  const existingState =
    reduxContext?.store && typeof reduxContext.store.getState === 'function'
      ? reduxContext.store.getState()
      : null
  const hasWorkspaceStore = Boolean(
    existingState &&
    typeof existingState === 'object' &&
    'workspace' in existingState,
  )
  const fallbackStore = useMemo(
    () => (hasWorkspaceStore ? null : createWorkspaceStore({ flags: getEffectiveFeatureFlags() })),
    [hasWorkspaceStore],
  )
  const content = sessionControl ? <ShellContent sessionControl={sessionControl} /> : <ShellWithOwnSession />
  if (fallbackStore) {
    return <Provider store={fallbackStore}>{content}</Provider>
  }
  return content
}
