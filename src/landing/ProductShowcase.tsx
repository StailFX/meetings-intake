import { ButtonBase, ReplicaMark } from '@replica/ui'
import { forwardRef, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { meeting, question, underway, views, waiting, type Example, type View } from './workspaceExample'
import { Showcase } from './ShowcaseStyles'
import { Icon } from './Icons'

function Owner({ name }: { name: string }) {
  return <span className="owner"><b aria-hidden="true">{name[0]}</b>{name}</span>
}

type WorkspaceProps = { example: Example; onReturn: () => void }

function CurrentTask({ example, onReturn }: WorkspaceProps) {
  return <div className="current-task">
    <div className="task-top">
      <span className="tag" data-phase={example.step}>{example.status}</span>
      <ButtonBase onClick={onReturn}><Icon name="up" size={16}/>К поручению</ButtonBase>
    </div>
    <strong>{example.task}</strong>
    <div className="task-meta"><Owner name={example.owner}/><span>{example.day}</span></div>
  </div>
}

function Digest({ example, onReturn }: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Сводка команды</h3><span>15–18 декабря</span></div>
    <CurrentTask example={example} onReturn={onReturn} />
    <div className="stats">
      <div>
        <Icon name="calendar" />
        <div><strong>Ближайшие сроки</strong> <b>{example.upcoming}</b>
          <p>{underway.owner} · {underway.task}</p>
        </div>
        <span>{underway.day}</span>
      </div>
      <div>
        <Icon name="clock" />
        <div><strong>Без подтверждения</strong> <b>{example.awaiting}</b>
          <p>{waiting.owner} · {waiting.task}</p>
        </div>
        <span>{waiting.day}</span>
      </div>
      <div>
        <Icon name="question" />
        <div><strong>Открытые вопросы</strong> <b>1</b><p>{question}</p></div>
        <span>В повестке</span>
      </div>
    </div>
  </>
}

function Board(props: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Доска поручений</h3><span>15 декабря</span></div>
    <CurrentTask {...props} />
    <div className="board-rows">
      {([['Ожидают ответа', waiting], ['В работе', underway]] as const).map(([status, task]) =>
        <div key={status}>
          <div className="lane"><i/>{status}</div>
          <div className="ticket"><strong>{task.task}</strong><Owner name={task.owner}/><span>{task.day}</span></div>
        </div>)}
    </div>
  </>
}

function Protocol({ example }: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Протокол встречи</h3>
      <span>{example.step === 'draft' ? 'До публикации' : 'Опубликовано'}</span>
    </div>
    <div className="draft">
      <div><small>Поручение</small><strong>{example.task}</strong></div>
      <div><small>Исполнитель</small><Owner name={example.owner}/></div>
      <div><small>Срок</small><span>{example.day}</span></div>
      <div><small>Исходная реплика</small><p>«{example.quote}»</p></div>
    </div>
  </>
}

function Transcript({ example }: WorkspaceProps) {
  return <>
    <div className="sheet-heading"><h3>Реплики встречи</h3><span>15 декабря</span></div>
    <div className="dialogue">
      {['Когда выйдет анонс?', example.quote, 'И ещё один вопрос. ' + question].map((line, i) =>
        <div key={line}>
          <small>0{i + 1}</small>
          <p>{line === example.quote && <strong>Выбранная реплика</strong>}{line}</p>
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
function Workspace({ view, ...props }: WorkspaceProps & { view: View }) {
  const Screen = screens[view]
  return <div className="workspace">
    <div className="sheet-bar"><ReplicaMark inverted size={24}/><b>Команда запуска</b><span>Пример</span></div>
    <div className="sheet-body">
      <div className="meeting-label">{meeting} · 15 декабря</div>
      <Screen {...props} />
    </div>
  </div>
}

export type ShowcaseHandle = { openAgenda: () => void }

export const ProductShowcase = forwardRef<ShowcaseHandle, WorkspaceProps>(function ProductShowcase(props, ref) {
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
    const button = <ButtonBase key={'control-' + view.id} id={id + view.id} ref={node => {
      if (node) triggers.current.set(view.id, node)
      else triggers.current.delete(view.id)
    }}
      className="view-button" aria-describedby={mobile ? undefined : id + view.id + '-detail'} aria-controls={id + view.id + '-panel'}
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
      <span>{view.label}</span>
      <Icon name={mobile ? 'chevron' : 'arrow'} size={18}/>
    </ButtonBase>
    return mobile ? button : <div key={view.id} className="tab-option" role="presentation">
      {button}
      <small id={id + view.id + '-detail'}>{view.detail}</small>
    </div>
  }

  function panel(view: typeof views[number]) {
    const visible = view.id === active && !collapsed
    return <div key={view.id} id={id + view.id + '-panel'} aria-labelledby={id + view.id}
      hidden={!visible} role={mobile ? 'region' : 'tabpanel'} tabIndex={mobile ? undefined : 0}>
      {visible && <>
        {mobile && <p className="view-detail">{view.detail}</p>}
        <Workspace view={view.id} {...props} />
      </>}
    </div>
  }

  return <Showcase className="section-width" aria-labelledby="features-heading">
    <div className="feature-title">
      <div className="kicker"><Icon name="wave" />Возможности</div>
      <h2 id="features-heading" tabIndex={-1}>Что осталось <em>после планёрки?</em></h2>
      <p>Кто взял задачу, а кому пора напомнить? Проверьте поручение из примера в сводке команды или откройте протокол и сверьтесь с репликой.</p>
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
