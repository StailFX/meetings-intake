import { Global } from '@emotion/react'
import type { MouseEvent, ReactNode } from 'react'
import { routeHref } from '../../../releaseRuntime'
import { agendaGlobalStyles, AgendaSurface } from '../styles/primitives'

export function SpaLink({
  href,
  className,
  navigate,
  children,
}: {
  href: string
  className?: string
  navigate?: (path: string) => void
  children: ReactNode
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!navigate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(href)
  }
  return (
    <a className={className} href={routeHref(href)} onClick={onClick}>
      {children}
    </a>
  )
}

export function AgendaLayout({ embedded, children }: { embedded?: boolean; children: ReactNode }) {
  if (embedded) {
    return (
      <AgendaSurface className="replica-agenda ra-embedded">
        <Global styles={agendaGlobalStyles} />
        <div className="ra-embedded-inner">{children}</div>
      </AgendaSurface>
    )
  }
  return (
    <AgendaSurface className="replica-agenda">
      <Global styles={agendaGlobalStyles} />
      <aside className="ra-nav">
        <a className="ra-brand" href="/"><span aria-hidden="true">▮▏</span> Реплика</a>
        <nav aria-label="Рабочее пространство">
          <a href="/agendas" aria-current="page">Повестка</a>
        </nav>
      </aside>
      <div className="ra-workspace">
        <header className="ra-top">Команда <span>/</span> Повестка</header>
        <main className="ra-main">{children}</main>
      </div>
    </AgendaSurface>
  )
}
