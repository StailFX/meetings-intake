import styled from '@emotion/styled'
import { Button } from '@replica/ui'
import { useState } from 'react'
import { replicaTheme as theme, viewEnterKeyframes } from './theme'

const moments = [
  { time: '02:14', quote: 'Анна, к среде подготовь смету на запуск.', task: 'Подготовить смету на запуск', owner: 'Анна', day: 'Среда' },
  { time: '05:40', quote: 'Олег, пришли макет афиши в четверг.', task: 'Отправить макет афиши', owner: 'Олег', day: 'Четверг' },
  { time: '08:22', quote: 'Лена, в пятницу опубликуй анонс.', task: 'Опубликовать анонс', owner: 'Лена', day: 'Пятница' },
]

const steps = [
  ['Добавьте запись', 'Загрузите аудиофайл, запишите встречу с микрофона или вставьте готовый текст.'],
  ['Проверьте протокол', 'Реплика предложит поручения. Уточните формулировки, сроки и исполнителей.'],
  ['Опубликуйте поручения', 'Команда увидит задачи на доске. Из каждой карточки можно вернуться к цитате.'],
]

const Page = styled.main`
  background: ${theme.bg};
  color: ${theme.ink};
  min-height: 100vh;
  min-height: 100svh;
  font: 16px/1.5 Inter, system-ui, sans-serif;
  text-align: left;
  overflow-wrap: anywhere;
  &, & * { box-sizing: border-box; }
  & :is(h1, h2, p, ol, blockquote) { margin: 0; padding: 0; color: inherit; }
  & button:focus-visible { outline: 3px solid ${theme.pine}; outline-offset: 3px; }
  .rl-wrap { max-width: 1344px; padding: 0 clamp(20px, 5vw, 72px); margin: auto; }
  header, .rl-brand, .rl-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  header { padding-block: 24px; border-bottom: 1px solid ${theme.line}; }
  header button { min-height: 44px; padding-inline: 24px; }
  .rl-brand { font-size: 24px; font-weight: 750; letter-spacing: -.05em; }
  .rl-brand svg { background: ${theme.pine}; border-radius: ${theme.radii.nav}; }
  .rl-hero {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
    gap: clamp(32px, 5vw, 80px);
    padding-block: clamp(48px, 6vw, 100px);
  }
  h1 {
    font: 750 clamp(42px, 5.85vw, 78px)/1.04 Inter, system-ui, sans-serif;
    letter-spacing: -.045em;
    color: ${theme.pineDeep};
  }
  h1 span { position: relative; display: inline-block; isolation: isolate; }
  h1 svg { position: absolute; z-index: -1; width: 104%; left: -2%; bottom: -.14em; height: .3em; }
  .rl-copy p {
    margin: 32px 0;
    max-width: 24em;
    color: ${theme.muted};
    font-size: clamp(17px, 1.5vw, 20px);
    text-wrap: pretty;
  }
  .rl-copy button { min-height: 56px; padding-inline: 24px; font-size: 17px; gap: 20px; }
  ol { display: grid; grid-template-columns: repeat(3, 1fr); list-style: none; gap: 5%; border-top: 1px solid ${theme.line}; padding: 36px 0 56px; }
  li { display: grid; align-content: start; grid-template-columns: auto 1fr; gap: 8px 16px; }
  li > span { grid-row: span 2; color: ${theme.pineHover}; font: 600 14px/26px ui-monospace, monospace; }
  h2 { font: 650 20px/1.3 Inter, system-ui, sans-serif; letter-spacing: -.03em; }
  li p { color: ${theme.muted}; }
  @media (max-width: 900px) {
    .rl-hero { grid-template-columns: 1fr; gap: 40px; }
    .rl-wrap { max-width: 680px; }
    h1 { font-size: clamp(36px, 10.6vw, 72px); }
    ol { grid-template-columns: 1fr; gap: 28px; }
    .rl-copy p { margin: 24px 0; max-width: 30em; }
  }
  @media (max-width: 480px) {
    header { padding-block: 16px; }
    header button { padding-inline: 16px; }
    .rl-hero { padding-block: 36px; gap: 32px; }
    .rl-copy button { width: 100%; }
  }
  @media (prefers-reduced-motion: reduce) {
    &&& * { animation: none; transition: none; }
  }
`

const Preview = styled.section`
  display: grid;
  gap: 24px;
  padding: clamp(20px, 3vw, 40px);
  border-radius: 24px;
  background: ${theme.pine};
  color: white;
  .rl-row strong { font-size: 17px; line-height: 1.25; letter-spacing: -.02em; }
  .rl-time { font: 500 14px/1 ui-monospace, monospace; color: ${theme.lime}; }
  .rl-wave { display: block; width: 100%; height: 68px; }
  .rl-wave path { transition: stroke 300ms ease; }
  .rl-moment { display: grid; gap: 24px; animation: ${viewEnterKeyframes} 260ms ${theme.motion.ease}; }
  blockquote { min-height: 2.6em; font-size: clamp(22px, 2vw, 28px); line-height: 1.3; letter-spacing: -.025em; text-wrap: balance; }
  .rl-task { display: grid; gap: 16px; background: white; color: ${theme.ink}; padding: 20px; border-radius: ${theme.radii.xl}; }
  .rl-task strong, .rl-meta, .rl-meta span, .rl-controls { display: flex; align-items: center; gap: 10px; }
  .rl-task strong { font-size: 18px; letter-spacing: -.025em; line-height: 1.3; }
  .rl-task svg { flex: none; color: ${theme.pine}; }
  .rl-meta { font-size: 14px; gap: 20px; color: ${theme.muted}; }
  .rl-meta span { gap: 8px; }
  .rl-meta b { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: ${theme.lime}; color: ${theme.pine}; }
  .rl-count { color: #d3e6dc; font-size: 14px; font-variant-numeric: tabular-nums; }
  .rl-controls button { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1px solid #679087; color: white; background: transparent; }
  .rl-controls button:is(:hover, :focus-visible) { background: ${theme.lime}; color: ${theme.pine}; outline-color: ${theme.lime}; }
  @media (min-width: 901px) and (max-width: 1030px) {
    .rl-task strong { min-height: 2.6em; }
  }
  @media (max-width: 520px) {
    &, .rl-moment { gap: 20px; }
    .rl-wave { height: 48px; }
    .rl-task { padding: 16px; gap: 12px; }
    .rl-task strong { font-size: 16px; min-height: 2.6em; }
    blockquote { font-size: 20px; }
  }
  @media (max-width: 395px) {
    blockquote { min-height: 3.9em; }
    .rl-meta { justify-content: space-between; gap: 4px; flex-wrap: wrap; }
  }
`

function Arrow({ back = false }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 10h14m-6-6 6 6-6 6" transform={back ? 'rotate(180 10 10)' : undefined} />
  </svg>
}

// Three phrases on the same timeline. Only the active one changes colour.
const waveform = moments.map((_, phrase) =>
  Array.from({ length: 28 }, (_, bar) => {
    const x = (phrase * 28 + bar) * 6 + 3
    const amplitude = 2 + Math.sin(Math.PI * bar / 27) * (17 + 10 * Math.sin(x * .72) + 3 * Math.cos(x))
    return `M${x} ${32 - Math.round(amplitude)} V${32 + Math.round(amplitude)}`
  }).join(' '),
)

function MeetingPreview() {
  const [index, setIndex] = useState(0)
  const { time, quote, task, day, owner } = moments[index]
  function move(delta: number) {
    setIndex(current => (current + delta + moments.length) % moments.length)
  }
  return <Preview aria-label="Как из реплики получается поручение">
    <div className="rl-row"><strong>Планёрка о запуске</strong><span className="rl-time">{time}</span></div>
    <svg aria-hidden="true" className="rl-wave" viewBox="0 0 504 64" preserveAspectRatio="none" strokeWidth="3" strokeLinecap="round">
      {waveform.map((d, position) => <path key={position} d={d} stroke={position === index ? theme.lime : '#528176'} />)}
    </svg>
    <div aria-live="polite" aria-atomic="true">
      <div key={index} className="rl-moment">
        <blockquote>«{quote}»</blockquote>
        <div className="rl-task">
          <strong>
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="5" /><path d="m8 12 3 3 5-6" />
            </svg>
            {task}
          </strong>
          <div className="rl-meta">
            <span><b aria-hidden="true">{owner[0]}</b>{owner}</span>
            <span>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18" />
              </svg>
              {day}
            </span>
          </div>
        </div>
      </div>
    </div>
    <div className="rl-row">
      <span className="rl-count">Реплика {index + 1} из {moments.length}</span>
      <div className="rl-controls">
        <Button type="button" variant="ghost" aria-label="Предыдущая реплика" onClick={() => move(-1)}><Arrow back /></Button>
        <Button type="button" variant="ghost" aria-label="Следующая реплика" onClick={() => move(1)}><Arrow /></Button>
      </div>
    </div>
  </Preview>
}

export function Landing({ onLogin, onRegister }: { onLogin: () => void; onRegister: () => void }) {
  return <Page>
    <div className="rl-wrap">
      <header>
        <div className="rl-brand">
          <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" stroke={theme.lime} strokeWidth="3.5" strokeLinecap="round">
            <path d="M10 15v10m7-15v20m7-15v10m7-15v20" />
          </svg>
          Реплика
        </div>
        <Button type="button" variant="secondary" onClick={onLogin}>Войти</Button>
      </header>
      <div className="rl-hero">
        <div className="rl-copy">
          <h1>От разговора<br /> до <span>поручения<svg aria-hidden="true" viewBox="0 0 320 24" preserveAspectRatio="none">
            <path d="M2 14Q146 -3 318 4L315 15Q146 11 5 24Z" fill={theme.lime} />
          </svg></span></h1>
          <p>Реплика превращает запись встречи в протокол. У каждого поручения есть исполнитель, срок и ссылка на точную цитату.</p>
          <Button type="button" onClick={onRegister} iconRight={<Arrow />}>Создать команду</Button>
        </div>
        <MeetingPreview />
      </div>
      <ol aria-label="Как работать в Реплике">
        {steps.map(([title, detail], i) => <li key={title}>
          <span aria-hidden="true">0{i + 1}</span><h2>{title}</h2><p>{detail}</p>
        </li>)}
      </ol>
    </div>
  </Page>
}
