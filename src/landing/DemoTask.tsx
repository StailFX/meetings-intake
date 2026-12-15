import { Button, ButtonBase, DatePicker } from '@replica/ui'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from './Icons'
import type { initialState, reducer, Step } from './demoState'
import { scenarios } from './scenarios'

const board = ['pending', 'todo', 'in_progress', 'done'] as const

const steps = {
  draft: ['Черновик', 'Опубликовать в примере'],
  pending: ['Ожидает принятия', 'Принять поручение'],
  todo: ['К работе', 'Начать'],
  in_progress: ['В работе', 'Завершить'],
  done: ['Готово', 'Вернуть в работу'],
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'long', year: value.startsWith('2026') ? undefined : 'numeric', timeZone: 'UTC',
  })
}

type Props = {
  state: typeof initialState
  dispatch: (action: Parameters<typeof reducer>[1]) => void
  interrupt: () => void
  onRegister: () => void
  onChoose: () => void
  source: boolean
  setSource: (open: boolean) => void
}

function hintFor(step: Step, genitive: string, date: string | null, changed: boolean) {
  if (step === 'done') return 'Поручение выполнено. Исходная реплика осталась под рукой.'
  if (step === 'todo') return 'Поручение принято. Теперь можно начать работу.'
  if (step !== 'draft') return 'Теперь вы действуете от лица ' + genitive + '.'
  if (!date) return 'Укажите срок перед публикацией.'
  return changed ? 'Срок изменён. Сверьте его с цитатой.' : 'Вы ведущий. Попробуйте изменить срок.'
}

export function DemoTask({ state, dispatch, interrupt, onRegister, onChoose, source, setSource }: Props) {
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
    target.current?.scrollIntoView({ block: 'nearest' })
    setFocus(undefined)
  }, [focus])

  function showSource(open: boolean) {
    interrupt()
    setSource(open)
    setFocus(open ? 'source' : 'return')
  }

  function go(back = false) {
    interrupt()
    dispatch(back ? { type: 'back' } : { type: 'advance', from: step })
    setFocus('step')
  }

  if (source) return <div data-source className="paper source" onKeyDown={event => {
    if (event.key === 'Escape') showSource(false)
  }}>
    <h3 ref={context} tabIndex={-1}>Как это прозвучало на встрече</h3>
    <div className="transcript">
      {index === 0 && <p>Что осталось к запуску?</p>}
      <p className="original">{scene.quote}</p>
      {index === 0 && <p>Кто согласует бюджет?</p>}
    </div>
    {index === 0 && <small>Пример расшифровки. В записи звучит выделенная фраза.</small>}
    {changed && <p className="difference">
      {scene.date ? 'На встрече — ' + scene.parts.find(part => part.kind === 'date')?.text + '.' : 'На встрече срок не назвали.'}
      {date ? ' В поручении — ' + formatDate(date) + '.' : ' В поручении срок не указан.'}
    </p>}
    <Button className="primary-step" onClick={() => showSource(false)} iconLeft={<Icon name="back" size={18}/>}>Вернуться к поручению</Button>
  </div>

  return <div className="paper" data-step={step}>
    {!draft && <div className="board">
      <strong>Доска поручений</strong>
      <ol aria-label="Этапы поручения">
        {board.map(item => <li key={item} aria-label={item === 'pending' ? 'Ожидают ответа' : undefined} aria-current={step === item ? 'step' : undefined}>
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
          today="2026-12-15" todayLabel="День встречи" min="2026-12-15" value={date}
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
