import { ButtonBase } from '@replica/ui'
import type { MutableRefObject } from 'react'
import { underway, views, type View } from './workspaceExample'
import { Showcase } from './ShowcaseStyles'
import { scrollToContent } from './useLandingMotion'
import { Icon } from './Icons'
import { ShowcaseWorkspace, type ShowcaseProps } from './ShowcaseStepsView'

type Props = ShowcaseProps & {
  id: string
  active: View
  leaving?: View
  collapsed: boolean
  mobile: boolean
  triggers: MutableRefObject<Map<View, HTMLButtonElement>>
  focusAfterRender: MutableRefObject<View | null>
  select: (view: View, close?: boolean) => void
  open: (view: View) => void
  clearLeaving: () => void
}

export function ShowcaseTabsPanel({
  id,
  active,
  leaving,
  collapsed,
  mobile,
  triggers,
  focusAfterRender,
  select,
  open,
  clearLeaving,
  ...workspaceProps
}: Props) {
  function control(view: typeof views[number], index: number) {
    const selected = view.id === active && !collapsed
    const button = <ButtonBase key={'control-' + view.id} id={id + view.id} ref={(node) => {
      if (node) triggers.current.set(view.id, node)
      else triggers.current.delete(view.id)
    }}
      className="view-button" aria-describedby={mobile ? undefined : id + view.id + '-detail'} aria-controls={id + view.id + '-panel'}
      role={mobile ? undefined : 'tab'} aria-selected={mobile ? undefined : selected}
      aria-expanded={mobile ? selected : undefined} tabIndex={mobile || selected ? 0 : -1}
      onClick={() => {
        if (mobile && !selected) focusAfterRender.current = view.id
        select(view.id, mobile && selected)
      }}
      onKeyDown={(event) => {
        if (mobile || event.altKey || event.ctrlKey || event.metaKey) return
        const n = views.length
        const destination = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n - 1 }
        const target = destination[event.key as keyof typeof destination]
        if (typeof target !== 'number') return
        event.preventDefault()
        const next = triggers.current.get(views[target].id)
        next?.focus({ preventScroll: true })
        scrollToContent(next)
      }}>
      <Icon name={view.icon} size={22} />
      <span>{view.label}</span>
      <Icon name={mobile ? 'chevron' : 'arrow'} size={18} />
    </ButtonBase>
    return mobile ? button : <div key={view.id} className="tab-option" role="presentation">
      {button}
      <small id={id + view.id + '-detail'}>{view.detail}</small>
    </div>
  }

  function panel(view: typeof views[number]) {
    const visible = view.id === active && !collapsed
    const exiting = view.id === leaving
    return <div key={view.id} id={id + view.id + '-panel'} aria-labelledby={id + view.id}
      data-leaving={exiting || undefined} aria-hidden={exiting || undefined} ref={(node) => { if (node) node.inert = exiting }}
      onAnimationEnd={(event) => {
        if (exiting && event.target === event.currentTarget) clearLeaving()
      }}
      hidden={!visible && !exiting} role={mobile ? 'region' : 'tabpanel'} tabIndex={mobile ? undefined : 0}>
      {(visible || exiting) && <div className="screen">
        {mobile && <p className="view-detail">{view.detail}</p>}
        <ShowcaseWorkspace view={view.id} open={open} {...workspaceProps} />
      </div>}
    </div>
  }

  return <Showcase className="section-width" aria-labelledby="features-heading">
    <div className="feature-title">
      <div className="kicker"><Icon name="wave" />Возможности</div>
      <h2 id="features-heading" tabIndex={-1}>Кому пора <em>напомнить?</em></h2>
      <p>Вере нужно проверить страницу запуска к {underway.day}. Илья ещё не подтвердил, что соберёт список гостей. Оба поручения видны в сводке.</p>
    </div>
    <div data-showcase>
      {mobile ? views.map((view, index) => <div key={view.id}>{control(view, index)}{panel(view)}</div>) :
        <>
          <div role="tablist" aria-label="Возможности Реплики" aria-orientation="vertical">
            <span className="tab-marker" aria-hidden="true"
              style={{ transform: `translateY(calc(${views.findIndex((view) => view.id === active)} * (100% + 4px)))` }} />
            {views.map(control)}
          </div>
          {views.map(panel)}
        </>}
    </div>
  </Showcase>
}
