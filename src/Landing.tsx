import { Button } from '@replica/ui'
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react'
import { Page } from './LandingStyles'
import estimate from './voice/estimate.mp3?inline'
import poster from './voice/poster.mp3?inline'
import launch from './voice/launch.mp3?inline'

const moments = [
  {
    audio: estimate, name: 'Анна', day: 'Среда', quote: 'к среде подготовь смету на запуск.',
    task: 'Подготовить смету на запуск',
    wave: [2,2,2,2,2,2,19,30,30,29,25,22,16,2,2,2,4,14,22,30,30,23,30,9,30,25,29,26,16,28,17,20,23,25,26,22,9,23,24,23,23,24,2,15,20,15,12,5,2,2,2,2,2,2,2,2],
  },
  {
    audio: poster, name: 'Олег', day: 'Четверг', quote: 'пришли макет афиши в четверг.',
    task: 'Отправить макет афиши',
    wave: [2,2,2,2,2,2,2,27,28,28,27,25,2,16,10,2,2,2,24,30,21,23,30,30,29,23,11,28,22,24,21,11,23,24,20,20,18,8,21,21,11,24,27,13,2,12,5,2,2,2,2,2,2,2,2,2],
  },
  {
    audio: launch, name: 'Лена', day: 'Пятница', quote: 'в пятницу опубликуй анонс.',
    task: 'Опубликовать анонс',
    wave: [2,2,2,2,2,2,20,29,30,29,26,26,24,16,2,2,2,2,27,28,15,27,30,10,18,30,19,22,23,20,26,24,26,4,15,26,23,8,21,23,23,22,19,13,20,16,3,2,2,2,2,2,2,2,2,2],
  },
]

const steps = [
  ['Добавьте запись', 'Загрузите файл, включите микрофон или вставьте готовую расшифровку.'],
  ['Проверьте протокол', 'Сверьте поручения с цитатами и уточните, кто за что отвечает и к какому сроку.'],
  ['Передайте команде', 'Опубликуйте задачи на доске. Исполнители смогут принять их и отметить результат.'],
]

const questions = [
  ['Можно ли загрузить готовую расшифровку?', 'Да. Во «Встречах» выберите «Текст», чтобы вставить реплики, или «Файл», чтобы загрузить расшифровку в TXT или JSON.'],
  ['Какие аудиофайлы подходят?', 'Во вкладке «Аудио» можно загрузить WAV, MP3, M4A, OGG, WEBM или FLAC размером до 100 МБ и длительностью до трёх часов. Там же можно записать встречу с микрофона.'],
  ['Что делать, если на встрече не назвали срок?', 'Поручение останется в черновике с пометкой «Требует уточнения». Выберите дату в календаре и сохраните правки. Остальные готовые поручения можно опубликовать сразу.'],
  ['Как проверить, о чём договорились?', 'Откройте карточку поручения и нажмите «К цитате». Реплика выделит исходную фразу в расшифровке встречи.'],
]

function Arrow({ back = false }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 10h14m-6-6 6 6-6 6" transform={back ? 'rotate(180 10 10)' : undefined} />
  </svg>
}

function Logo() {
  return <span className="rl-brand">
    <svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round">
      <path d="M10 15v10m7-15v20m7-15v10m7-15v20" />
    </svg>
    Реплика
  </span>
}

function VoicePlayer({ moment }: { moment: typeof moments[number] }) {
  const ref = useRef<HTMLAudioElement>(null)
  const wave = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    setPlaying(false)
    setFailed(false)
    wave.current?.style.removeProperty('--played')
    const audio = ref.current
    return () => audio?.pause()
  }, [moment.audio])
  useEffect(() => {
    if (!playing) return
    const audio = ref.current
    if (!audio) return
    let frame: number
    function tick() {
      if (audio && audio.duration) wave.current?.style.setProperty('--played', String(audio.currentTime / audio.duration))
      frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [playing])

  async function toggle() {
    const audio = ref.current
    if (!audio) return
    if (!audio.paused) return audio.pause()
    setFailed(false)
    try {
      await audio.play()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setFailed(true)
    }
  }

  return <div className="rl-player">
    <audio key={moment.audio} ref={ref} src={moment.audio} preload="none" onPlaying={() => setPlaying(true)}
      onPause={() => setPlaying(false)} onEnded={() => wave.current?.style.removeProperty('--played')} />
    <Button type="button" className="rl-play" aria-label={playing ? 'Пауза' : 'Прослушать реплику'} onClick={toggle}>
      <svg width="22" height="22" viewBox="0 0 22 22" fill="currentColor" aria-hidden="true">
        {playing ? <path d="M5 4h4v14H5zM13 4h4v14h-4z" /> : <path d="M6 4.1a1 1 0 0 1 1.5-.87l12 6.9a1 1 0 0 1 0 1.74l-12 6.9A1 1 0 0 1 6 17.9z" />}
      </svg>
    </Button>
    {failed ? <span role="alert">Не удалось включить звук. Попробуйте ещё раз.</span> :
      <div key={moment.name} ref={wave} className="rl-wave" aria-hidden="true">
        {moment.wave.map((size, i) => <i key={i} style={{
          '--position': i / moment.wave.length,
          height: size * 3 + '%',
          animationDelay: i * 6 + 'ms',
        } as CSSProperties} />)}
      </div>}
  </div>
}

function MeetingPreview() {
  const [{ index, dir, step }, setSlide] = useState<{
    index: number
    dir: 'initial' | 'next' | 'prev'
    step: number
  }>({ index: 0, dir: 'initial', step: 0 })
  const dotRefs = useRef<Array<HTMLButtonElement | null>>([])
  const moment = moments[index]
  function move(delta: 1 | -1) {
    setSlide(current => ({
      index: (current.index + delta + moments.length) % moments.length,
      dir: delta > 0 ? 'next' : 'prev',
      step: current.step + 1,
    }))
  }
  function goTo(target: number) {
    setSlide(current => {
      if (target === current.index) return current
      return {
        index: target,
        dir: target > current.index ? 'next' : 'prev',
        step: current.step + 1,
      }
    })
  }
  function onStageKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    let nextIndex: number | null = null
    let nextDir: 'next' | 'prev' | null = null
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % moments.length
      nextDir = 'next'
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + moments.length) % moments.length
      nextDir = 'prev'
    } else if (event.key === 'Home') {
      nextIndex = 0
      nextDir = index === 0 ? null : 'prev'
    } else if (event.key === 'End') {
      nextIndex = moments.length - 1
      nextDir = index === moments.length - 1 ? null : 'next'
    }
    if (nextIndex === null) return
    event.preventDefault()
    if (nextDir) {
      setSlide(current => ({ index: nextIndex!, dir: nextDir!, step: current.step + 1 }))
    }
    const active = document.activeElement
    if (active instanceof HTMLButtonElement && dotRefs.current.includes(active)) {
      dotRefs.current[nextIndex]?.focus()
    }
  }
  return <section className="rl-stage" data-dir={dir} aria-label="Как из реплики получается поручение" onKeyDown={onStageKeyDown}>
    <div className="rl-orbits" aria-hidden="true">
      {Array.from({ length: 19 }, (_, i) => <i key={i} style={{transform: 'rotate(' + i * 4 + 'deg)'}} />)}
    </div>
    <div className="rl-stack">
      <div className="rl-record">
        <div className="rl-row">
          <strong>Планёрка о запуске</strong>
          <span className="rl-counter">{index+1} / {moments.length}</span>
        </div>
        <VoicePlayer moment={moment} />
        <blockquote key={step}>«<em>{moment.name}</em>, {moment.quote}»</blockquote>
      </div>
      <div aria-live="polite" aria-atomic="true" className="rl-result">
        <div key={step} className="rl-task">
          <span className="rl-check" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="m4 10 4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
          <strong>{moment.task}</strong>
          <div className="rl-meta">
            <span><b aria-hidden="true">{moment.name[0]}</b>{moment.name}</span>
            <span><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18" />
            </svg>{moment.day}</span>
          </div>
        </div>
      </div>
    </div>
    <div className="rl-controls">
      <Button type="button" variant="ghost" aria-label="Предыдущая реплика" onClick={() => move(-1)}><Arrow back /></Button>
      <div className="rl-dots" role="group" aria-label="Выбор примера">
        {moments.map((item, i) => (
          <button
            key={item.name}
            ref={node => { dotRefs.current[i] = node }}
            type="button"
            className="rl-dot"
            aria-label={`Пример ${i + 1} из ${moments.length}`}
            aria-current={i === index ? 'true' : undefined}
            onClick={() => goTo(i)}
          >
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <Button type="button" variant="ghost" aria-label="Следующая реплика" onClick={() => move(1)}><Arrow /></Button>
    </div>
  </section>
}

function Questions() {
  const [open, setOpen] = useState<number>()
  return <section className="rl-faq" aria-labelledby="rl-questions">
    <h2 id="rl-questions" tabIndex={-1}>Вопросы и ответы</h2>
    <div>{questions.map(([question, answer], i) =>
      <div className="rl-question" key={question}>
        <h3><button type="button" aria-expanded={open === i} aria-controls={'rl-answer-'+i} onClick={() => setOpen(open === i ? undefined : i)}>
          {question}<span aria-hidden="true" />
        </button></h3>
        <div className="rl-answer" aria-hidden={open !== i} id={'rl-answer-'+i}><div><p>{answer}</p></div></div>
      </div>
    )}</div>
  </section>
}

function jump(id: string) {
  const target = document.getElementById(id)
  target?.focus({preventScroll: true})
  target?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
}

export function Landing({ onLogin, onRegister }: { onLogin: () => void; onRegister: () => void }) {
  return <Page>
    <div className="rl-wrap">
      <header>
        <Logo />
        <nav aria-label="О Реплике">
          <button type="button" onClick={() => jump('rl-how')}>Как это работает</button>
          <button type="button" onClick={() => jump('rl-questions')}>Вопросы</button>
        </nav>
        <Button type="button" variant="secondary" className="rl-login" onClick={onLogin} iconRight={<Arrow />}>Войти</Button>
      </header>
      <div className="rl-hero">
        <div className="rl-copy">
          <h1>От разговора<br />до <em>поручения</em></h1>
          <p>Загрузите запись встречи. Реплика соберёт протокол, найдёт поручения и свяжет каждое с точной цитатой.</p>
          <Button type="button" onClick={onRegister} iconRight={<Arrow />}>Создать команду</Button>
        </div>
        <MeetingPreview />
      </div>
      <section className="rl-steps" aria-labelledby="rl-how">
        <h2 id="rl-how" tabIndex={-1}>Как это работает</h2>
        <ol>{steps.map(([title, detail], i) => <li key={title}>
          <div className="rl-icon" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="30" height="30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d={['M4 13v6m6-11v16m6-21v26m6-21v16m6-11v6','M7 4h14l5 5v17q0 2-2 2H7q-2 0-2-2V6q0-2 2-2z M20 4v7h6M10 15h11M10 20h8','M4 6h24v20H4zM12 6v20M20 6v20M8 11v4m8-4v8m8-8v2'][i]} />
            </svg>
          </div>
          <h3>{title}</h3><p>{detail}</p>
        </li>)}</ol>
      </section>
      <Questions />
      <footer>
        <Logo />
        <div className="rl-footer-actions">
          <Button type="button" variant="secondary" className="rl-login" onClick={onLogin} iconRight={<Arrow />}>Войти</Button>
          <Button type="button" onClick={onRegister} iconRight={<Arrow />}>Создать команду</Button>
        </div>
      </footer>
    </div>
  </Page>
}
