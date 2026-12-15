import { ButtonBase, ReplicaMark } from '@replica/ui'
import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { announcement, estimate, meeting, poster, question, quote, views, type View } from './workspaceExample'
import { Showcase } from './ShowcaseStyles'
import { Icon } from './Icons'

function Owner({ name }: { name: string }) {
  return <span className="owner"><b aria-hidden="true">{name[0]}</b>{name}</span>
}

function Digest() {
  return <>
    <div className="sheet-heading"><h3>Сводка команды</h3><span>16 декабря</span></div>
    <div className="stats">
      <div><strong>1</strong><Icon name="calendar" /><span>Ближайшие сроки</span></div>
      <div><strong>1</strong><Icon name="clock" /><span>Без подтверждения</span></div>
      <div><strong>1</strong><Icon name="question" /><span>Открытые вопросы</span></div>
    </div>
    <div className="sheet-list">
      <div><strong>{poster.task}</strong><Owner name={poster.owner}/><span className="tag">{poster.day}</span></div>
      <div><strong>{announcement.task}</strong><Owner name={announcement.owner}/><span className="tag wait">Ждём ответа</span></div>
      <div><strong>{question}</strong><span className="tag open">Вопрос открыт</span></div>
    </div>
  </>
}

function Board() {
  return <>
    <div className="sheet-heading"><h3>Доска поручений</h3><span>16 декабря</span></div>
    <div className="board-rows">
      {([['Ожидают ответа', announcement], ['В работе', poster], ['Готово', estimate]] as const).map(([status, task]) =>
        <div key={status}>
          <div className="lane"><i/>{status}</div>
          <div className="ticket"><strong>{task.task}</strong><Owner name={task.owner}/><span>{task.day}</span></div>
        </div>)}
    </div>
  </>
}

function Protocol() {
  return <>
    <div className="sheet-heading"><h3>Протокол встречи</h3><span>До публикации</span></div>
    <div className="draft">
      <div><small>Поручение</small><strong>{poster.task}</strong></div>
      <div><small>Исполнитель</small><Owner name={poster.owner}/></div>
      <div><small>Срок</small><span>{poster.day}</span></div>
      <div><small>Исходная реплика</small><p>«{quote}»</p></div>
    </div>
  </>
}

function Transcript() {
  return <>
    <div className="sheet-heading"><h3>Реплики встречи</h3><span>14 декабря</span></div>
    <div className="dialogue">
      {['Когда выйдет анонс?', quote, 'Успеем согласовать до пятницы?'].map((line, i) =>
        <div key={line}>
          <small>0{i + 1}</small>
          <p>{line === quote && <strong>Выбранная реплика</strong>}{line}</p>
        </div>)}
    </div>
  </>
}

function Agenda() {
  return <>
    <div className="sheet-heading"><h3>Повестка встречи</h3><span>18 декабря</span></div>
    <div className="agenda-details">
      <div>
        <small>Порядок обсуждения</small>
        <strong>{question}</strong>
        <span className="tag">5 минут</span>
      </div>
      <div>
        <small>Бюджет времени</small>
        <strong>5 из 20 минут</strong>
        <div className="budget" aria-hidden="true"/>
        <span>Осталось 15 минут</span>
      </div>
    </div>
  </>
}

const screens = { digest: Digest, board: Board, protocol: Protocol, source: Transcript, agenda: Agenda }
function Workspace({ view }: { view: View }) {
  const Screen = screens[view]
  return <div className="workspace">
    <div className="sheet-bar"><ReplicaMark inverted size={24}/><b>Команда запуска</b><span>Пример</span></div>
    <div className="sheet-body">
      <div className="meeting-label">{meeting} · 14 декабря</div>
      <Screen />
    </div>
  </div>
}

export type ShowcaseHandle = { openAgenda: () => void }

export const ProductShowcase = forwardRef<ShowcaseHandle>(function ProductShowcase(_, ref) {
  const id = useId()
  const [active, setActive] = useState<View>('digest')
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches)
  const triggers = useRef(new Map<View, HTMLButtonElement>())
  const focusAfterRender = useRef<View | null>(null)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 899px)')
    const update = () => {
      for (const [view, element] of triggers.current) {
        if (element === document.activeElement) focusAfterRender.current = view
      }
      setMobile(media.matches)
      setCollapsed(false)
    }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    if (!focusAfterRender.current) return
    const trigger = triggers.current.get(focusAfterRender.current)
    trigger?.focus({ preventScroll: true })
    trigger?.scrollIntoView({ block: 'nearest' })
    focusAfterRender.current = null
  }, [mobile, active, collapsed])

  useImperativeHandle(ref, () => ({
    openAgenda() {
      setActive('agenda')
      setCollapsed(false)
      const trigger = triggers.current.get('agenda')
      trigger?.focus({ preventScroll: true })
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => {
        const destination = mobile ? trigger : trigger?.closest('[data-showcase]')
        destination?.scrollIntoView({ block: mobile ? 'start' : 'center', behavior: reduced ? 'instant' : 'smooth' })
      })
    },
  }), [mobile])

  function control(view: typeof views[number], index: number) {
    const selected = view.id === active && !collapsed
    return <ButtonBase key={'control-' + view.id} id={id + view.id} ref={node => {
      if (node) triggers.current.set(view.id, node)
      else triggers.current.delete(view.id)
    }}
      className="view-button" aria-label={view.label} aria-controls={id + view.id + '-panel'}
      role={mobile ? undefined : 'tab'} aria-selected={mobile ? undefined : selected}
      aria-expanded={mobile ? selected : undefined} tabIndex={mobile || selected ? 0 : -1}
      onClick={() => {
        if (mobile && !selected) focusAfterRender.current = view.id
        setActive(view.id)
        setCollapsed(mobile && selected)
      }}
      onKeyDown={event => {
        if (mobile || event.altKey || event.ctrlKey || event.metaKey) return
        const n = views.length
        const destination = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n-1 }
        const target = destination[event.key as keyof typeof destination]
        if (typeof target !== 'number') return
        event.preventDefault()
        triggers.current.get(views[target].id)?.focus()
      }}>
      <Icon name={view.icon} size={22} />
      <span>{view.label}{!mobile && <small>{view.detail}</small>}</span>
      <Icon name={mobile ? 'chevron' : 'arrow'} size={18}/>
    </ButtonBase>
  }

  function panel(view: typeof views[number]) {
    const visible = view.id === active && !collapsed
    return <div key={view.id} id={id + view.id + '-panel'} aria-labelledby={id + view.id}
      hidden={!visible} role={mobile ? 'region' : 'tabpanel'} tabIndex={mobile ? undefined : 0}>
      {visible && <>
        {mobile && <p className="view-detail">{view.detail}</p>}
        <Workspace view={view.id} />
      </>}
    </div>
  }

  return <Showcase className="section-width" aria-labelledby="features-heading">
    <div className="feature-title">
      <div className="kicker"><Icon name="wave" />Возможности</div>
      <h2 id="features-heading" tabIndex={-1}>Что осталось <em>после планёрки?</em></h2>
      <p>Смета готова. А кто согласует бюджет? В сводке видны сроки и открытые вопросы. То, что требует обсуждения, можно добавить в следующую повестку.</p>
    </div>
    <div data-showcase>
      {mobile ? views.map((view, index) => <div key={view.id}>{control(view, index)}{panel(view)}</div>) :
        <>
          <div role="tablist" aria-label="Возможности Реплики" aria-orientation="vertical">{views.map(control)}</div>
          {views.map(panel)}
        </>}
    </div>
  </Showcase>
})
