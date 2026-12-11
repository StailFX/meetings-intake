import AgendaScreen from './AgendaScreen'

export default function Screen() {
  const path = window.location.pathname
  const route = /^\/agendas(?:\/([\w-]+))?\/?$/.exec(path)
  if (route) return <AgendaScreen id={route[1]} />

  return (
    <main>
      <p>Реплика</p>
      <h1>Оболочка, повестка и источники</h1>
      <p>Стартовый экран приложения meetings-intake.</p>
      <a href="/agendas">Открыть повестки</a>
    </main>
  )
}
