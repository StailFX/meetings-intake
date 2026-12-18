import { ButtonBase, IconButton } from '@replica/ui'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { scrollToContent } from './useLandingMotion'
import { Icon } from './Icons'
import { Stage } from './DemoStyles'
import { DemoTask } from './DemoTask'
import { VoicePlayer, type VoicePlayerHandle } from './VoicePlayer'
import { meetingDate, meetingDateShort } from './dates'
import { scenarios } from './scenarios'
import type { initialState, reducer } from './demoState'

export type DemoHandle = { focusExample: () => void; explore: () => void }
type Props = {
  state: typeof initialState
  dispatch: (action: Parameters<typeof reducer>[1]) => void
  onRegister: () => void
  onSummary: () => void
  onAction: (action: string) => void
}

export const MeetingDemo = forwardRef<DemoHandle, Props>(function MeetingDemo({ onRegister, onSummary, onAction, state, dispatch }, ref) {
  const { index, step } = state
  const scene = scenarios[index]
  const [highlight, setHighlight] = useState<string>()
  const [spoken, setSpoken] = useState<string>()
  const [started, setStarted] = useState(false)
  const [source, setSource] = useState(false)
  const [returnToTask, setReturnToTask] = useState(false)
  const [generation, setGeneration] = useState(0)
  const [direction, setDirection] = useState<'prev' | 'next'>()
  const refocusPlayer = useRef(false)
  const timers = useRef<number[]>([])
  const player = useRef<VoicePlayerHandle>(null)
  const stage = useRef<HTMLElement>(null)
  const choices = useRef<Array<HTMLButtonElement | null>>([])

  const cancel = useCallback(() => {
    timers.current.forEach(id => window.clearTimeout(id))
    timers.current = []
    setHighlight(undefined)
    setSpoken(undefined)
  }, [])
  const interrupt = useCallback(() => {
    cancel()
    player.current?.pause()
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

  useLayoutEffect(() => {
    if (!refocusPlayer.current) return
    refocusPlayer.current = false
    const play = stage.current?.querySelector<HTMLButtonElement>('.play')
    ;(play ?? choices.current[index])?.focus({ preventScroll: true })
  }, [index])

  useLayoutEffect(() => {
    if (!returnToTask) return
    setReturnToTask(false)
    const card = stage.current?.querySelector<HTMLElement>('[data-step]')
    if (!card) return
    card.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
    const { top, bottom, height } = card.getBoundingClientRect()
    if (top >= 0 && bottom <= window.innerHeight) return
    if (height <= window.innerHeight) scrollToContent(card, 'center')
    else scrollToContent(card.querySelector('[role=status]')?.parentElement, 'start')
  }, [returnToTask])

  function focusExample() {
    const example = stage.current
    if (!example) return
    example.focus({ preventScroll: true })
    const { top, bottom, height } = example.getBoundingClientRect()
    if (top >= 0 && bottom <= window.innerHeight) return
    scrollToContent(example, height > window.innerHeight ? 'start' : 'center')
  }

  useImperativeHandle(ref, () => ({
    focusExample,
    explore() {
      if (step !== 'draft' || source || scene.date !== state.date) {
        interrupt()
        setSource(false)
        setReturnToTask(true)
        return
      }
      focusExample()
      setStarted(true)
      if (scene.audio) return player.current?.replay()
      cancel()
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const order = scene.parts.filter(part => part.kind !== 'plain').map(part => part.kind)
      if (!scene.date) order.splice(1, 0, 'date')
      timers.current = [440, 1500, 2560, 4080].map((time, i) =>
        window.setTimeout(() => setHighlight(order[i]), time))
    },
  }))

  function change(target?: number) {
    if (target === index) return
    interrupt()
    setDirection(target === undefined ? undefined : target < index ? 'prev' : 'next')
    setSource(false)
    setStarted(false)
    setGeneration(n => n + 1)
    dispatch(target === undefined ? { type: 'reset' } : { type: 'select', index: target })
  }

  return <Stage aria-label="Как из реплики получается поручение" tabIndex={-1}
    ref={stage} data-dir={direction} onKeyDown={event => {
      if (!(event.target instanceof Element) || !event.target.closest('.play') ||
          event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      refocusPlayer.current = true
      change((index + (event.key === 'ArrowRight' ? 1 : -1) + scenarios.length) % scenarios.length)
    }} data-highlight={highlight ?? spoken} data-explained={started}>
    <div className="panel">
      <div className="recording">
        <div className="row meeting">
          <h2>Планёрка о запуске</h2>
          <time dateTime={meetingDate}>{meetingDateShort}</time>
          <IconButton title="Сначала" aria-label="Сначала" onClick={() => change()}><Icon name="reset" size={18}/></IconButton>
        </div>
        {scene.audio
          ? <VoicePlayer ref={player} key={generation} track={scene.audio} onStart={cancel} onCue={setSpoken} />
          : <div className="audio text-only"><Icon name="quote" />Текстовый пример без записи</div>}
        <blockquote key={scene.label} aria-live="polite">«{scene.parts.map((part, i) =>
          <span key={i} data-part={part.kind}>{part.text}</span>)}»</blockquote>
      </div>
      <DemoTask key={generation} state={state} dispatch={dispatch} interrupt={interrupt}
        source={source} setSource={setSource} onRegister={onRegister} onSummary={onSummary}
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
