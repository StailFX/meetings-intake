import { useContext, useMemo } from 'react'
import { Provider, ReactReduxContext } from 'react-redux'
import { useSession, type SessionControl } from './GuestAccess'
import { getEffectiveApiBaseUrl, getEffectiveFeatureFlags } from './releaseRuntime'
import { ShellContent } from './shell/ShellContent'
import {
  ShellLayout as _ShellLayout,
  Sidebar as _Sidebar,
  TopBar as _TopBar,
} from './shell/shellLayout.styles'
import {
  DisabledSectionCard as _DisabledSectionCard,
  StageContainer as _StageContainer,
  ToastBanner as _ToastBanner,
} from './shell/shellStage.styles'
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
