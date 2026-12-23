import { Button, ButtonBase, ReplicaMark } from '@replica/ui'
import { useReducer, useRef, useState } from 'react'
import { Closing, Navigation, Soundscape, type Destination, type GuestActions } from './features/landing/components/Closing'
import { Icon } from './features/landing/components/Icons'
import { MeetingDemo, type DemoHandle } from './features/landing/components/MeetingDemo'
import { NextMeeting } from './features/landing/components/NextMeeting'
import { ProductShowcase, type ShowcaseHandle } from './features/landing/components/ProductShowcase'
import { Questions } from './features/landing/components/Questions'
import { useGuestMetadata } from './features/landing/hooks/useGuestMetadata'
import { scrollToContent, useLandingMotion } from './features/landing/hooks/useLandingMotion'
import { initialState, reducer } from './features/landing/model/demoState'
import { workspaceFor } from './features/landing/model/workspaceExample'
import { Hero } from './features/landing/styles/hero'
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
            <p>Реплика превращает запись или текст встречи в черновик задач. Сразу видно, кто что обещал и к какому сроку.</p>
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
