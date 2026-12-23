import { Button } from '@replica/ui'
import { SERVER_WORKSPACE } from '../../../releaseRuntime'
import { DisabledSectionCard } from '../styles/stageCards'

export function SandboxProtocolCard({ onMeetings }: { onMeetings: () => void }) {
  return (
    <section className="rs-card rs-sandbox-protocol">
      <h1>Протокол встречи</h1>
      <p className="rs-muted">Автоматический разбор протокола доступен в общем пространстве команды.</p>
      <div className="rs-row-actions">
        <Button as="a" href={SERVER_WORKSPACE + '/protocols'} target="_blank" rel="noreferrer">
          Перейти в общее пространство
        </Button>
        <Button type="button" variant="secondary" onClick={onMeetings}>
          Импортировать встречу
        </Button>
      </div>
    </section>
  )
}

export function DisabledSectionNotice({
  title,
  description,
  onMeetings,
}: {
  title: string
  description: string
  onMeetings: () => void
}) {
  return (
    <DisabledSectionCard className="rs-card rs-disabled-section" aria-label="Раздел отключён">
      <h1>{title}</h1>
      <p className="rs-muted">{description}</p>
      <div className="rs-row-actions">
        <Button type="button" onClick={onMeetings}>Перейти ко встречам</Button>
      </div>
    </DisabledSectionCard>
  )
}
