import type { ComponentType } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import Screen from './Screen'
import MeetingsScreen, { matchMeetingRoute } from './MeetingsScreen'

export { getMeeting, getSegment, importMeeting, listMeetings } from './meetingStorage'

function IntakeScreen() {
  const route = matchMeetingRoute(window.location.pathname)
  if (route) return <MeetingsScreen route={route} />
  return <><Screen />{window.location.pathname === '/' && <a href="/meetings">Открыть встречи</a>}</>
}

export default { default: IntakeScreen }
let root: Root | undefined
export function mount(Component: ComponentType, element: HTMLElement) {
  unmount()
  root = createRoot(element)
  root.render(<Component />)
}
export function unmount() {
  root?.unmount()
  root = undefined
}
