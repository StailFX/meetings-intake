import { Global, css } from '@emotion/react'
import styled from '@emotion/styled'
import type { MouseEvent, ReactNode } from 'react'
import { routeHref } from '../releaseRuntime'
import { resolveTheme, shimmerKeyframes, viewEnterKeyframes } from '../theme'
import { agendaBaseStyles } from './agendaBase.styles'
import { agendaControlsStyles } from './agendaControls.styles'
import { agendaLayoutStyles } from './agendaLayout.styles'
import { agendaListStyles } from './agendaList.styles'
import { agendaPickerStyles } from './agendaPicker.styles'
import { agendaTopicsStyles } from './agendaTopics.styles'

const agendaGlobalStyles = css`
  ${agendaBaseStyles}
  ${agendaLayoutStyles}
  ${agendaControlsStyles}
  ${agendaListStyles}
  ${agendaTopicsStyles}
  ${agendaPickerStyles}
`

export const AgendaSurface = styled.div`
  min-width: 0;
  color: ${({ theme }) => resolveTheme(theme).ink};
  @media (prefers-reduced-motion: no-preference) {
    .ra-list[data-animate] {
      animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
    }
  }
`

export const AgendaHero = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.hero};
`

export const AgendaBox = styled.section`
  min-width: 0;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

export const AgendaSummaryAside = styled.aside`
  min-width: 0;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

export const AgendaTopicItem = styled.li`
  border-radius: 14px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  background: #fbfcf9;
`

export const AgendaSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
`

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
