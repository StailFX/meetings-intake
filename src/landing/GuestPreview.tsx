import { Button, ButtonBase, ReplicaMark } from '@replica/ui'
import { useId, useRef, useState } from 'react'
import { Icon } from './Icons'
import { Hero } from './HeroStyles'
import { MeetingDemo, type DemoHandle } from './MeetingDemo'

// One family of curves, gradually changing phase like a fading voice.
function Soundscape() {
  const id = useId()
  return <svg className="soundscape" aria-hidden="true" viewBox="0 0 1440 460" preserveAspectRatio="none">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
        <stop stopColor="#80dbb9" stopOpacity=".4"/>
        <stop offset=".23" stopColor="#cafa96" stopOpacity=".77"/>
        <stop offset=".56" stopColor="#62dbba" stopOpacity=".16"/>
        <stop offset="1" stopColor="#a5ef9e" stopOpacity=".58"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke={`url(#${id})`} strokeWidth=".85">
      {Array.from({ length: 54 }, (_, n) => {
        const t = n / 53
        return <path key={n} opacity={.85 - t * .66}
          d={`M-20 ${200 + t*260} C200 ${540-t*370} 381 ${197+t*282} 590 ${280+t*59} S930 ${521-t*445} 1150 ${242+t*138} S1390 ${36+t*275} 1490 ${90+t*235}`} />
      })}
    </g>
  </svg>
}

type Props = { onLogin: () => void; onRegister: () => void }
export function Landing({ onLogin, onRegister }: Props) {
  const demo = useRef<DemoHandle>(null)
  const [action, setAction] = useState('Разобрать пример')
  return <Hero>
    <Soundscape />
    <header>
      <span className="branding"><ReplicaMark inverted size={38} />Реплика</span>
      <Button variant="ghost" className="signin" onClick={onLogin} iconRight={<Icon name="login" size={18}/>}>Войти</Button>
    </header>
    <div className="composition">
      <section className="intro" aria-labelledby="headline">
        <div className="eyebrow"><Icon name="wave" size={22}/>Поручения из встреч</div>
        <h1 id="headline">Встреча прошла.{' '}<em>Что дальше?</em></h1>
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
}
