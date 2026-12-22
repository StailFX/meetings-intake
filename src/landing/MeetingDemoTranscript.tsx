import { ButtonBase, IconButton } from '@replica/ui'
import { useEffect, type MutableRefObject, type RefObject } from 'react'
import { Icon } from './Icons'
import { VoicePlayer, type VoicePlayerHandle } from './VoicePlayer'
import { scrollToContent } from './useLandingMotion'
import { meetingDate, meetingDateShort } from './dates'
import { scenarios } from './scenarios'

export function useDemoStageObservers(
  stageRef: RefObject<HTMLElement>,
  cancel: () => void,
  interrupt: () => void,
  timersRef: MutableRefObject<number[]>,
) {
  useEffect(() => {
    const visibility = () => { if (document.hidden) interrupt() }
    const node = stageRef.current
    const observer = typeof IntersectionObserver !== 'undefined' && node
      ? new IntersectionObserver((entries) => {
          if (entries[0] && !entries[0].isIntersecting) interrupt()
        })
      : null
    if (observer && node) observer.observe(node)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', cancel)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      observer?.disconnect()
      motion.removeEventListener('change', cancel)
      document.removeEventListener('visibilitychange', visibility)
      timersRef.current.forEach((id) => window.clearTimeout(id))
    }
  }, [stageRef, cancel, interrupt, timersRef])
}

export function focusTaskCard(stage: HTMLElement | null) {
  const card = stage?.querySelector<HTMLElement>('[data-step]')
  if (!card) return
  card.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
  const { top, bottom, height } = card.getBoundingClientRect()
  if (top >= 0 && bottom <= window.innerHeight) return
  if (height <= window.innerHeight) scrollToContent(card, 'center')
  else scrollToContent(card.querySelector('[role=status]')?.parentElement, 'start')
}

export function focusDemoStage(example: HTMLElement | null) {
  if (!example) return
  example.focus({ preventScroll: true })
  const { top, bottom, height } = example.getBoundingClientRect()
  if (top >= 0 && bottom <= window.innerHeight) return
  scrollToContent(example, height > window.innerHeight ? 'start' : 'center')
}

type TranscriptProps = {
  scene: typeof scenarios[number]
  generation: number
  playerRef: RefObject<VoicePlayerHandle>
  onReset: () => void
  onStart: () => void
  onCue: (part?: string) => void
}

export function MeetingDemoTranscript({
  scene,
  generation,
  playerRef,
  onReset,
  onStart,
  onCue,
}: TranscriptProps) {
  return <div className="recording">
    <div className="row meeting">
      <h2>Планёрка о запуске</h2>
      <time dateTime={meetingDate}>{meetingDateShort}</time>
      <IconButton title="Сначала" aria-label="Сначала" onClick={onReset}><Icon name="reset" size={18} /></IconButton>
    </div>
    {scene.audio
      ? <VoicePlayer ref={playerRef} key={generation} track={scene.audio} onStart={onStart} onCue={onCue} />
      : <div className="audio text-only"><Icon name="quote" />Текстовый пример без записи</div>}
    <blockquote key={scene.label} aria-live="polite">«{scene.parts.map((part, i) =>
      <span key={i} data-part={part.kind}>{part.text}</span>)}»</blockquote>
  </div>
}

type ChoicesProps = {
  index: number
  choicesRef: MutableRefObject<Array<HTMLButtonElement | null>>
  onSelect: (target: number) => void
}

export function MeetingDemoChoices({ index, choicesRef, onSelect }: ChoicesProps) {
  return <div className="scenarios" role="group" aria-label="Выбор примера">
    {scenarios.map((item, i) => <ButtonBase key={item.label} aria-pressed={i === index}
      ref={(node) => { choicesRef.current[i] = node }}
      onClick={() => onSelect(i)}
      onKeyDown={(event) => {
        const last = scenarios.length - 1
        const destination = { Home: 0, End: last, ArrowLeft: i ? i - 1 : last, ArrowRight: i === last ? 0 : i + 1 }
        const target = destination[event.key as keyof typeof destination]
        if (typeof target !== 'number' || event.altKey || event.ctrlKey || event.metaKey) return
        event.preventDefault()
        onSelect(target)
        choicesRef.current[target]?.focus()
      }}>{item.label}</ButtonBase>)}
  </div>
}
