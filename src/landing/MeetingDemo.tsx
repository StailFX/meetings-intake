import { ButtonBase, IconButton } from '@replica/ui'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useReducer, useRef, useState } from 'react'
import { Icon } from './Icons'
import { Stage } from './DemoStyles'
import { DemoTask } from './DemoTask'
import { VoicePlayer } from './VoicePlayer'
import { scenarios } from './scenarios'
import { initialState, reducer } from './demoState'

export type DemoHandle = { explore: () => void }
type Props = { onRegister: () => void; onAction: (action: string) => void }

export const MeetingDemo = forwardRef<DemoHandle, Props>(function MeetingDemo({ onRegister, onAction }, ref) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { index, step } = state
  const scene = scenarios[index]
  const [highlight, setHighlight] = useState<string>()
  const [started, setStarted] = useState(false)
  const [source, setSource] = useState(false)
  const [generation, setGeneration] = useState(0)
  const timers = useRef<number[]>([])
  const stage = useRef<HTMLElement>(null)
  const choices = useRef<Array<HTMLButtonElement | null>>([])

  const cancel = useCallback(() => {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
    setHighlight(undefined)
  }, [])
  const interrupt = useCallback(() => {
    cancel()
    stage.current?.querySelector('audio')?.pause()
  }, [cancel])

  useEffect(() => {
    const visibility = () => { if (document.hidden) interrupt() }
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) interrupt()
    })
    observer.observe(stage.current!)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', cancel)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', cancel)
      document.removeEventListener('visibilitychange', visibility)
      timers.current.forEach(id => window.clearTimeout(id))
    }
  }, [cancel, interrupt])

  useEffect(() => {
    onAction(step === 'done' ? 'К результату' : step !== 'draft' || source || scene.date !== state.date
      ? 'Продолжить пример' : started ? 'Повторить разбор' : 'Разобрать пример')
  }, [onAction, step, source, started, scene, state.date])

  useImperativeHandle(ref, () => ({
    explore() {
      interrupt()
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      stage.current?.focus({ preventScroll: true })
      stage.current?.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' })
      if (step !== 'draft' || source || scene.date !== state.date) return
      setStarted(true)
      if (reduced) return
      const order = scene.parts.filter(part => part.kind !== 'plain').map(part => part.kind)
      if (!scene.date) order.splice(1, 0, 'date')
      timers.current = [320, 960, 1680, 2800].map((time, i) =>
        window.setTimeout(() => setHighlight(order[i]), time))
    },
  }))

  function change(target?: number) {
    if (target === index) return
    interrupt()
    setSource(false)
    setStarted(false)
    setGeneration(n => n + 1)
    dispatch(target === undefined ? { type: 'reset' } : { type: 'select', index: target })
  }

  return <Stage aria-label="Как из реплики получается поручение" tabIndex={-1}
    ref={stage} data-highlight={highlight} data-explained={started}>
    <div className="panel">
      <div className="recording">
        <div className="row meeting">
          <h2>Планёрка о запуске</h2>
          <time dateTime="2026-12-15">15 дек 2026</time>
          <IconButton title="Сначала" aria-label="Сначала" onClick={() => change()}><Icon name="reset" size={18}/></IconButton>
        </div>
        {scene.audio
          ? <VoicePlayer key={generation} track={scene.audio} onStart={cancel} />
          : <div className="audio text-only"><Icon name="quote" />Текстовый пример без записи</div>}
        <blockquote key={scene.label} aria-live="polite">«{scene.parts.map((part, i) =>
          <span key={i} data-part={part.kind}>{part.text}</span>)}»</blockquote>
      </div>
      <DemoTask key={generation} state={state} dispatch={dispatch} interrupt={interrupt}
        source={source} setSource={setSource} onRegister={onRegister}
        onChoose={() => choices.current[index]?.focus()} />
      <div className="scenarios" role="group" aria-label="Выбор примера">
        {scenarios.map((item, i) => <ButtonBase key={item.label} aria-pressed={i === index}
          ref={node => { choices.current[i] = node }}
          onClick={() => change(i)}
          onKeyDown={event => {
            const last = scenarios.length - 1
            const target = ({ Home: 0, End: last, ArrowLeft: i ? i-1 : last,
              ArrowRight: i === last ? 0 : i+1 } as Record<string, number>)[event.key]
            if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return
            event.preventDefault()
            change(target)
            choices.current[target]?.focus()
          }}>{item.label}</ButtonBase>)}
      </div>
    </div>
    <p className="caption">Интерактивный пример · {state.date !== scene.date || step !== 'draft'
      ? 'Смена примера сбросит изменения' : 'Данные подготовлены заранее'}</p>
  </Stage>
})
