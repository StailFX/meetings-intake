import { Button, ReplicaMark } from '@replica/ui'
import { useId } from 'react'
import { guestColors, replicaTheme } from '../../../theme'

export function AccessSoundscape() {
  const id = useId()
  return (
    <svg className="access-soundscape" aria-hidden="true" viewBox="0 0 1440 420" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor={guestColors.mark.mint} stopOpacity=".35" />
          <stop offset=".28" stopColor={replicaTheme.lime} stopOpacity=".72" />
          <stop offset=".62" stopColor={guestColors.mark.teal} stopOpacity=".18" />
          <stop offset="1" stopColor={guestColors.mark.limeSoft} stopOpacity=".52" />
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
