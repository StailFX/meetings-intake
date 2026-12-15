import { Button, ButtonBase, ReplicaMark } from '@replica/ui'
import { useId } from 'react'
import { Icon } from './Icons'

export type GuestActions = {
  onLogin: () => void
  onRegister: () => void
}

export type Destination = 'example' | 'features' | 'questions'

export function Navigation({ jump, label }: { jump: (target: Destination) => void; label: string }) {
  return <nav aria-label={label}>
    <ButtonBase onClick={() => jump('example')}>Пример</ButtonBase>
    <ButtonBase onClick={() => jump('features')}>Возможности</ButtonBase>
    <ButtonBase onClick={() => jump('questions')}>Вопросы</ButtonBase>
  </nav>
}

// A single family of curves, gradually changing phase like a fading voice.
export function Soundscape() {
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

export function Closing({ jump, onLogin, onRegister }: GuestActions & { jump: (target: Destination) => void }) {
  return <footer>
    <div className="closing">
      <Soundscape />
      <div className="section-width">
        <h2>Проведите встречу. <em>Получите план действий.</em></h2>
        <p>Создайте команду и добавьте запись или текст встречи. Проверьте поручения перед публикацией.</p>
        <div className="closing-actions">
          <Button className="register" onClick={onRegister} iconRight={<Icon name="arrow" />}>Создать команду</Button>
          <ButtonBase onClick={() => jump('example')}><Icon name="up" size={17}/>Вернуться к примеру</ButtonBase>
        </div>
      </div>
    </div>
    <div className="footer-line section-width">
      <span className="branding"><ReplicaMark inverted size={32}/>Реплика</span>
      <Navigation label="Разделы страницы" jump={jump} />
      <Button variant="ghost" className="signin" onClick={onLogin} iconRight={<Icon name="login" size={18}/>}>Войти</Button>
    </div>
  </footer>
}
