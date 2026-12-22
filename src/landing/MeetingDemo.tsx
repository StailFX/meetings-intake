import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { Stage } from './DemoStyles'
import { DemoTask } from './DemoTask'
import type { VoicePlayerHandle } from './VoicePlayer'
import {
  focusDemoStage,
  focusTaskCard,
  MeetingDemoChoices,
  MeetingDemoTranscript,
  useDemoStageObservers,
} from './MeetingDemoTranscript'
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
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
    setHighlight(undefined)
    setSpoken(undefined)
  }, [])
  const interrupt = useCallback(() => {
    cancel()
    player.current?.pause()
  }, [cancel])

  useDemoStageObservers(stage, cancel, interrupt, timers)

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
    focusTaskCard(stage.current)
  }, [returnToTask])

  function focusExample() {
    focusDemoStage(stage.current)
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
      const order = scene.parts.filter((part) => part.kind !== 'plain').map((part) => part.kind)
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
    setGeneration((n) => n + 1)
    dispatch(target === undefined ? { type: 'reset' } : { type: 'select', index: target })
  }

  return <Stage aria-label="Как из реплики получается поручение" tabIndex={-1}
    ref={stage} data-dir={direction} onKeyDown={(event) => {
      if (!(event.target instanceof Element) || !event.target.closest('.play') ||
          event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      refocusPlayer.current = true
      change((index + (event.key === 'ArrowRight' ? 1 : -1) + scenarios.length) % scenarios.length)
    }} data-highlight={highlight ?? spoken} data-explained={started}>
    <div className="panel">
      <MeetingDemoTranscript
        scene={scene}
        generation={generation}
        playerRef={player}
        onReset={() => change()}
        onStart={cancel}
        onCue={setSpoken}
      />
      <DemoTask key={generation} state={state} dispatch={dispatch} interrupt={interrupt}
        source={source} setSource={setSource} onRegister={onRegister} onSummary={onSummary}
        onChoose={() => choices.current[index]?.focus()} />
      <MeetingDemoChoices index={index} choicesRef={choices} onSelect={change} />
    </div>
    <p className="caption">Интерактивный пример · {state.date !== scene.date || step !== 'draft'
      ? 'Смена примера сбросит изменения' : 'Данные подготовлены заранее'}</p>
  </Stage>
})
