import { Button, ReplicaMark } from '@replica/ui'
import { useId } from 'react'

export function AccessSoundscape() {
  const id = useId()
  return (
    <svg className="access-soundscape" aria-hidden="true" viewBox="0 0 1440 420" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#80dbb9" stopOpacity=".35" />
          <stop offset=".28" stopColor="#d8f6a2" stopOpacity=".72" />
          <stop offset=".62" stopColor="#62dbba" stopOpacity=".18" />
          <stop offset="1" stopColor="#a5ef9e" stopOpacity=".52" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id})`} strokeWidth=".85">
        {Array.from({ length: 36 }, (_, n) => {
          const t = n / 35
          return (
            <path
              key={n}
              opacity={0.78 - t * 0.6}
              d={`M-20 ${170 + t * 230} C220 ${470 - t * 330} 410 ${170 + t * 240} 620 ${250 + t * 52} S960 ${460 - t * 390} 1180 ${210 + t * 120} S1390 ${40 + t * 240} 1480 ${86 + t * 210}`}
            />
          )
        })}
      </g>
    </svg>
  )
}

function AccessBackArrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M10.5 3.5 6 8l4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function AccessWaveGlyph() {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" fill="none" aria-hidden="true">
      <path
        d="M2 8h2.2l1.6-4.5L8.2 13l2.6-10 2.3 7.8L15 6.5 16.4 8H18"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function AccessHeader({ busy, onBackHome }: { busy: boolean; onBackHome?: () => void }) {
  return (
    <header className="access-topbar">
      <span className="access-top-brand">
        <ReplicaMark inverted size={32} />
        Реплика
      </span>
      {onBackHome && (
        <Button variant="ghost" className="access-home" disabled={busy} iconLeft={<AccessBackArrow />} onClick={onBackHome}>
          На главную
        </Button>
      )}
    </header>
  )
}

export function AccessStory() {
  return (
    <div className="access-story" aria-hidden="true">
      <div className="access-kicker"><AccessWaveGlyph />Поручения из встреч</div>
      <p className="access-headline">От слов<em>к поручениям</em></p>
      <p className="access-lead">
        Превращайте записи и расшифровки встреч в проверенные задачи с привязкой к цитатам и срокам.
      </p>
      <ol className="access-steps">
        <li>
          <span className="access-step-num">01</span>
          <span className="access-step-copy">
            <strong>Протокол с цитатами</strong>
            <span>Каждое поручение и решение связано с репликой</span>
          </span>
        </li>
        <li>
          <span className="access-step-num">02</span>
          <span className="access-step-copy">
            <strong>Командная доска</strong>
            <span>Исполнители, сроки и статусы без ручного переноса</span>
          </span>
        </li>
        <li>
          <span className="access-step-num">03</span>
          <span className="access-step-copy">
            <strong>Повестка и сводка</strong>
            <span>Контекст готов к следующей встрече команды</span>
          </span>
        </li>
      </ol>
    </div>
  )
}
