import { meetingDate, nextWeekday } from './dates'

type Part = {
  kind: 'name' | 'date' | 'action' | 'plain'
  text: string
}

type Scenario = {
  label: string
  name: string
  genitive: string
  task: string
  date: string | null
  audio: 'estimate' | 'poster' | 'launch' | null
  parts: Part[]
  quote: string
}

function scenario(input: Omit<Scenario, 'quote'>): Scenario {
  return { ...input, quote: input.parts.map(part => part.text).join('') }
}

export const scenarios = [
  scenario({
    label: 'Смета',
    name: 'Анна',
    genitive: 'Анны',
    task: 'Подготовить смету на запуск',
    date: nextWeekday(meetingDate, 3),
    audio: 'estimate',
    parts: [
      { kind: 'name', text: 'Анна' },
      { kind: 'plain', text: ', ' },
      { kind: 'date', text: 'к среде' },
      { kind: 'plain', text: ' ' },
      { kind: 'action', text: 'подготовь смету на запуск' },
      { kind: 'plain', text: '.' },
    ],
  }),
  scenario({
    label: 'Афиша',
    name: 'Олег',
    genitive: 'Олега',
    task: 'Отправить макет афиши',
    date: nextWeekday(meetingDate, 4),
    audio: 'poster',
    parts: [
      { kind: 'name', text: 'Олег' },
      { kind: 'plain', text: ', ' },
      { kind: 'action', text: 'пришли макет афиши' },
      { kind: 'plain', text: ' ' },
      { kind: 'date', text: 'в четверг' },
      { kind: 'plain', text: '.' },
    ],
  }),
  scenario({
    label: 'Анонс',
    name: 'Лена',
    genitive: 'Лены',
    task: 'Опубликовать анонс',
    date: nextWeekday(meetingDate, 5),
    audio: 'launch',
    parts: [
      { kind: 'name', text: 'Лена' },
      { kind: 'plain', text: ', ' },
      { kind: 'date', text: 'в пятницу' },
      { kind: 'plain', text: ' ' },
      { kind: 'action', text: 'опубликуй анонс' },
      { kind: 'plain', text: '.' },
    ],
  }),
  scenario({
    label: 'Без срока',
    name: 'Олег',
    genitive: 'Олега',
    task: 'Запросить у клиента исходники баннеров',
    date: null,
    audio: null,
    parts: [
      { kind: 'name', text: 'Олег' },
      { kind: 'plain', text: ', ' },
      { kind: 'action', text: 'запроси у клиента исходники баннеров' },
      { kind: 'plain', text: '.' },
    ],
  }),
]
