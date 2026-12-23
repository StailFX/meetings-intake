import { Button } from '@replica/ui'
import type { RefObject } from 'react'
import { formatDate } from '../model/demoState'
import type { scenarios } from '../model/scenarios'
import { Icon } from './Icons'

type Props = {
  index: number
  scene: typeof scenarios[number]
  date: string | null
  changed: boolean
  contextRef: RefObject<HTMLHeadingElement>
  onBack: () => void
}

export function DemoSourceCard({ index, scene, date, changed, contextRef, onBack }: Props) {
  return <div data-source className="paper source" onKeyDown={event => {
    if (event.key === 'Escape') onBack()
  }}>
    <h3 ref={contextRef} tabIndex={-1}>Как это прозвучало на встрече</h3>
    <div className="transcript">
      {index === 0 && <p>Что осталось к запуску?</p>}
      <p className="original">{scene.quote}</p>
      {index === 0 && <p>Кто согласует бюджет?</p>}
    </div>
    {index === 0 && <small>Пример расшифровки. В записи звучит выделенная фраза.</small>}
    {changed && <p className="difference">
      {scene.date ? 'На встрече — ' + scene.parts.find(part => part.kind === 'date')?.text + '.' : 'На встрече срок не назвали.'}
      {date ? ' В поручении — ' + formatDate(date) + '.' : ' В поручении срок не указан.'}
    </p>}
    <Button className="primary-step" onClick={onBack} iconLeft={<Icon name="back" size={18}/>}>Вернуться к поручению</Button>
  </div>
}
