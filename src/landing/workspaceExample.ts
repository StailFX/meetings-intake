// A separate meeting, independent of the editable demo in the hero.
export const views = [
  { id: 'digest', label: 'Сводка', icon: 'digest', detail: 'Проверьте сроки и узнайте, кто ещё не принял поручение.' },
  { id: 'board', label: 'Доска', icon: 'board', detail: 'Следите за задачей от принятия до завершения.' },
  { id: 'protocol', label: 'Протокол', icon: 'document', detail: 'Уточните формулировку, исполнителя и срок до публикации.' },
  { id: 'source', label: 'Реплики', icon: 'quote', detail: 'Вернитесь к словам участника вместе с контекстом разговора.' },
  { id: 'agenda', label: 'Повестка', icon: 'calendar', detail: 'Выберите открытый вопрос и выделите время на обсуждение.' },
] as const

export type View = typeof views[number]['id']

export const estimate = { task: 'Подготовить смету на запуск', owner: 'Анна', day: '16 декабря' }
export const poster = { task: 'Отправить макет афиши', owner: 'Олег', day: '17 декабря' }
export const announcement = { task: 'Опубликовать анонс', owner: 'Лена', day: '18 декабря' }
export const question = 'Кто согласует бюджет?'
export const quote = 'Олег, пришли макет афиши в четверг.'
export const meeting = 'Подготовка запуска'
