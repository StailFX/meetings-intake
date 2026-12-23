import { Button, ButtonBase, DatePicker } from '@replica/ui'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { scrollToContent } from '../hooks/useLandingMotion'
import { meetingDate } from '../model/dates'
import { boardSteps, formatDate, hintFor, steps, type initialState, type reducer } from '../model/demoState'
import { scenarios } from '../model/scenarios'
import { DemoSourceCard } from './DemoSourceCard'
import { Icon } from './Icons'

type Props = {
  state: typeof initialState
  dispatch: (action: Parameters<typeof reducer>[1]) => void
  interrupt: () => void
  onRegister: () => void
  onSummary: () => void
  onChoose: () => void
  source: boolean
  setSource: (open: boolean) => void
}

export function DemoTask({ state, dispatch, interrupt, onRegister, onSummary, onChoose, source, setSource }: Props) {
  const { step, date, index } = state
  const scene = scenarios[index]
  const draft = step === 'draft'
  const done = step === 'done'
  const changed = date !== scene.date
  const [label, action] = steps[step]
  const [focus, setFocus] = useState<'step' | 'source' | 'return'>()
  const statusId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const context = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    if (!focus) return
    const target = focus === 'step' ? heading : focus === 'source' ? context : trigger
    target.current?.focus({ preventScroll: true })
    scrollToContent(target.current)
    setFocus(undefined)
  }, [focus])

  function showSource(open: boolean) { interrupt(); setSource(open); setFocus(open ? 'source' : 'return') }
  function go(back = false) { interrupt(); dispatch(back ? { type: 'back' } : { type: 'advance', from: step }); setFocus('step') }

  if (source) {
    return <DemoSourceCard index={index} scene={scene} date={date} changed={changed} contextRef={context} onBack={() => showSource(false)} />
  }

  return <div className="paper" data-step={step}>
    {!draft && <div className="board">
      <div className="row board-title">
        <strong>Доска<span> поручений</span></strong>
        {done ? <ButtonBase onClick={() => { interrupt(); onSummary() }}>
          Открыть сводку<Icon name="arrow" size={16}/>
        </ButtonBase> : <span>{boardSteps.indexOf(step) + 1} из {boardSteps.length}</span>}
      </div>
      <ol aria-label="Этапы поручения">
        {boardSteps.map((item, i) => <li key={item} data-past={i < boardSteps.indexOf(step)} aria-label={item === 'pending' ? 'Ожидают ответа' : undefined} aria-current={step === item ? 'step' : undefined}>
          {item === 'pending' ? 'Ответ' : steps[item][0]}
        </li>)}
      </ol>
    </div>}
    <div className="row">
      <span id={statusId} key={step} className="status" role="status">{done && <Icon name="check" size={16}/>}{!date ? 'Требует уточнения' : label}</span>
      <ButtonBase className="source-button" ref={trigger} onClick={() => showSource(true)}>
        <Icon name="quote" size={16}/>К цитате
      </ButtonBase>
    </div>
    <h3 ref={heading} aria-describedby={statusId} tabIndex={-1} data-field="action">{scene.task}</h3>
    <div className="meta">
      <span data-field="name" className="person"><span className="avatar" aria-hidden="true">{scene.name[0]}</span>{scene.name}</span>
      <div data-field="date" onClickCapture={interrupt} onKeyDownCapture={interrupt}>
        {draft ? <DatePicker className="date" label="Срок" hideLabel placeholder="Указать срок"
          today={meetingDate} todayLabel="День встречи" min={meetingDate} value={date}
          onChange={value => dispatch({ type: 'setDate', date: value })} /> :
          date && <span className="deadline"><Icon name="calendar" size={17}/>{formatDate(date)}</span>}
      </div>
    </div>
    <p className="hint" aria-live="polite">{hintFor(step, scene.genitive, date, changed)}</p>
    <div className="controls">
      <Button className="primary-step" disabled={!date} iconRight={<Icon name="arrow" size={18}/>}
        onClick={event => {
          // A second click at the same position belongs to the previous step.
          if (event.detail > 1) return
          if (done) onRegister()
          else go()
        }}>
        {done ? 'Создать команду' : action}
      </Button>
      {!draft && <ButtonBase className="previous" aria-label="Назад в примере"
        onClick={event => { if (event.detail < 2) go(true) }}><Icon name="back" /></ButtonBase>}
    </div>
    {done && <div className="row done-links">
      <ButtonBase onClick={() => go()}>{action}</ButtonBase>
      <ButtonBase onClick={onChoose}>Другой пример</ButtonBase>
    </div>}
  </div>
}
