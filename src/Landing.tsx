import { Button, ButtonBase, ReplicaMark } from '@replica/ui'
import { useReducer, useRef, useState } from 'react'
import { Closing, Navigation, Soundscape, type Destination, type GuestActions } from './landing/Closing'
import { Hero } from './landing/HeroStyles'
import { Icon } from './landing/Icons'
import { MeetingDemo, type DemoHandle } from './landing/MeetingDemo'
import { NextMeeting } from './landing/NextMeeting'
import { ProductShowcase, type ShowcaseHandle } from './landing/ProductShowcase'
import { Questions } from './landing/Questions'
import { initialState, reducer } from './landing/demoState'
import { workspaceFor } from './landing/workspaceExample'
import { useGuestMetadata } from './landing/useGuestMetadata'
import { scrollToContent, useLandingMotion } from './landing/useLandingMotion'
import { Page } from './LandingStyles'

export function Landing({ onLogin, onRegister }: GuestActions) {
  useGuestMetadata()
  const page = useLandingMotion()
  const headline = useRef<HTMLHeadingElement>(null)
  const demo = useRef<DemoHandle>(null)
  const showcase = useRef<ShowcaseHandle>(null)
  const [state, dispatch] = useReducer(reducer, initialState)
  const [minutes, setMinutes] = useState(5)
  const [action, setAction] = useState('Разобрать пример')

  function jump(target: Destination) {
    if (target === 'example') return demo.current?.focusExample()
    const heading = document.getElementById(target + '-heading')
    heading?.focus({ preventScroll: true })
    scrollToContent(heading, 'start')
  }

  return <Page ref={page}>
    <ButtonBase className="skip" onClick={() => {
      headline.current?.focus({ preventScroll: true })
      scrollToContent(headline.current)
    }}>К содержанию</ButtonBase>
    <main>
      <Hero>
        <Soundscape />
        <header>
          <span className="branding"><ReplicaMark inverted size={38} />Реплика</span>
          <Navigation label="О Реплике" jump={jump} />
          <Button variant="ghost" className="signin" onClick={onLogin} iconRight={<Icon name="login" size={18}/>}>Войти</Button>
        </header>
        <div className="composition">
          <section className="intro" aria-labelledby="headline">
            <div className="eyebrow"><Icon name="wave" size={22}/>Поручения из встреч</div>
            <h1 ref={headline} tabIndex={-1} id="headline">Встреча прошла.{' '}<em>Что дальше?</em></h1>
            <p>Реплика превращает запись встречи в задачи со сроками и исполнителями. Не придётся искать в чате, кто что обещал.</p>
            <div className="actions">
              <Button className="register" onClick={onRegister} iconRight={<Icon name="arrow" />}>Создать команду</Button>
              <ButtonBase className="explore" onClick={() => demo.current?.explore()}>
                <span><Icon name="play" size={15}/></span>{action}
              </ButtonBase>
            </div>
          </section>
          <MeetingDemo ref={demo} state={state} dispatch={dispatch} onRegister={onRegister}
            onAction={setAction} onSummary={() => showcase.current?.openSummary()} />
        </div>
      </Hero>
      <ProductShowcase ref={showcase} example={workspaceFor(state)} onReturn={() => jump('example')}
        minutes={minutes} onMinutesChange={setMinutes} />
      <NextMeeting minutes={minutes} showAgenda={() => showcase.current?.openAgenda()} />
      <Questions />
    </main>
    <Closing onLogin={onLogin} onRegister={onRegister} jump={jump} />
  </Page>
}
