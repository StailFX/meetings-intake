import AgendaScreen from './AgendaScreen'
import MeetingImportScreen from './MeetingImportScreen'

function decodeSegment(encoded: string) {
  try { return decodeURIComponent(encoded) }
  catch { return null }
}

export default function Screen() {
  const path = window.location.pathname
  const meeting = /^\/meetings(?:\/([\w-]+))?\/?$/.exec(path)
  if (meeting) return <MeetingImportScreen meetingId={meeting[1]} />
  const source = /^\/sources\/([\w-]+)\/segments\/([^/]+)\/?$/.exec(path)
  if (source) {
    const segmentId = decodeSegment(source[2])
    if (segmentId === null) return <p role="alert">Некорректная ссылка на реплику.</p>
    return <MeetingImportScreen meetingId={source[1]} segmentId={segmentId} />
  }
  const route = /^\/agendas(?:\/([\w-]+))?\/?$/.exec(path)
  if (route) return <AgendaScreen id={route[1]} />

  return (
    <main>
      <p>Реплика</p>
      <h1>Оболочка, повестка и источники</h1>
      <p>Стартовый экран приложения meetings-intake.</p>
      <p><a href="/agendas">Открыть повестки</a></p>
      <p><a href="/meetings">Импортировать встречу</a></p>
    </main>
  )
}
