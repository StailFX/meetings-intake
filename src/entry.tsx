import type { ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import Screen from './Screen'
import { configureRelease, SERVER_WORKSPACE } from './releaseRuntime'
export { getMeeting, getSegment, listMeetings } from './meetingApi'
export default { default: Screen }
let root: Root | undefined
export async function mount(Component: ComponentType, element: HTMLElement) {
  unmount()
  const generation = mountGeneration
  // Fire.app installs this exact public virtual module before mounting the app.
  let boardVersion: unknown
  const local = import.meta.env.PROD && location.origin !== SERVER_WORKSPACE
  if (local && window.System) {
    const config = await window.System.import<{ getFeatureValue?: (app: string, key: string, fallback?: unknown) => unknown }>(
      'https://brojs.ru/virtual-module.js').catch(() => undefined)
    boardVersion = config?.getFeatureValue?.('meetings-intake', 'boardVersion')
  }
  if (generation !== mountGeneration) return
  configureRelease(local, boardVersion)
  root = createRoot(element)
  root.render(<Component />)
}
let mountGeneration = 0
export function unmount() {
  mountGeneration++
  root?.unmount()
  root = undefined
}
