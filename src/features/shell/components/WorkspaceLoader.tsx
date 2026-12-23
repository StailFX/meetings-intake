import { Suspense, lazy, useLayoutEffect, type ReactNode } from 'react'
import type { SessionControl } from '../../../GuestAccess'
import { evictFailedSystemChunk } from '../../../systemRetry'

let workspacePromise: Promise<typeof import('../../../Shell')> | null = null
let workspaceShell: ReturnType<typeof lazy<typeof import('../../../Shell')['default']>> | null = null

export function loadWorkspace() {
  workspacePromise ??= import('../../../Shell').catch(error => {
    workspacePromise = null
    workspaceShell = null
    evictFailedSystemChunk(error)
    throw error
  })
  return workspacePromise
}

function getWorkspaceShell() {
  workspaceShell ??= lazy(loadWorkspace)
  return workspaceShell
}

function ShellReadyPing({ onReady }: { onReady: () => void }) {
  useLayoutEffect(() => {
    onReady()
  }, [onReady])
  return null
}

export function WorkspaceLoader({
  sessionControl,
  onReady,
  fallback = null,
}: {
  sessionControl: SessionControl
  onReady: () => void
  fallback?: ReactNode
}) {
  const WorkspaceShell = getWorkspaceShell()
  return (
    <Suspense fallback={fallback}>
      <WorkspaceShell sessionControl={sessionControl} />
      <ShellReadyPing onReady={onReady} />
    </Suspense>
  )
}
