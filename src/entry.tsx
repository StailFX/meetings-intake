import type { ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import Screen from './Screen'
import {
  configureRelease,
  isBrojsHost,
  isSandboxRequested,
  resolveRemoteVersion,
} from './releaseRuntime'
export { getMeeting, getSegment, listMeetings } from './meetingApi'
export default { default: Screen }

let root: Root | undefined
let mountGeneration = 0

type VirtualModuleConfig = {
  getFeatureValue?: (app: string, key: string, fallback?: unknown) => unknown
}

export async function mount(Component: ComponentType, element: HTMLElement) {
  unmount()
  const generation = mountGeneration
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
  configureRelease({
    local,
    brojs,
    boardVersion: resolveRemoteVersion('boardVersion', {
      search: location.search,
      feature: config?.getFeatureValue?.('meetings-intake', 'boardVersion'),
      brojsGlobal,
    }),
    protocolVersion: resolveRemoteVersion('protocolVersion', {
      search: location.search,
      feature: config?.getFeatureValue?.('meetings-intake', 'protocolVersion'),
      brojsGlobal,
    }),
    followupVersion: resolveRemoteVersion('followupVersion', {
      search: location.search,
      feature: config?.getFeatureValue?.('meetings-intake', 'followupVersion'),
      brojsGlobal,
    }),
  })
  root = createRoot(element)
  root.render(<Component />)
}

export function unmount() {
  mountGeneration++
  root?.unmount()
  root = undefined
}
