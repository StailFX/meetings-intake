import { Button, ButtonBase, ReplicaMark } from '@replica/ui'
import { useRef, useState } from 'react'
import { Closing, Navigation, Soundscape, type Destination, type GuestActions } from './landing/Closing'
import { Hero } from './landing/HeroStyles'
import { Icon } from './landing/Icons'
import { MeetingDemo, type DemoHandle } from './landing/MeetingDemo'
import { NextMeeting } from './landing/NextMeeting'
import { ProductShowcase, type ShowcaseHandle } from './landing/ProductShowcase'
import { Questions } from './landing/Questions'
import { Page } from './LandingStyles'

export function Landing({ onLogin, onRegister }: GuestActions) {
  const headline = useRef<HTMLHeadingElement>(null)
  const demo = useRef<DemoHandle>(null)
  const showcase = useRef<ShowcaseHandle>(null)
  const [action, setAction] = useState('Разобрать пример')

  function jump(target: Destination) {
    if (target === 'example') return demo.current?.focusExample()
    const heading = document.getElementById(target + '-heading')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return <Page>
    <ButtonBase className="skip" onClick={() => headline.current?.focus()}>К содержанию</ButtonBase>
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
            <p>Реплика с помощью ИИ находит в разговоре задачи, исполнителей и сроки. Вы сверяете их с цитатой и видите, кто принял поручение и что уже готово.</p>
            <div className="actions">
              <Button className="register" onClick={onRegister} iconRight={<Icon name="arrow" />}>Создать команду</Button>
              <ButtonBase className="explore" onClick={() => demo.current?.explore()}>
                <span><Icon name="play" size={15}/></span>{action}
              </ButtonBase>
            </div>
          </section>
          <MeetingDemo ref={demo} onRegister={onRegister} onAction={setAction} />
        </div>
      </Hero>
      <ProductShowcase ref={showcase} />
      <NextMeeting showAgenda={() => showcase.current?.openAgenda()} />
      <Questions />
    </main>
    <Closing onLogin={onLogin} onRegister={onRegister} jump={jump} />
  </Page>
}
