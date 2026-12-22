import { Button, ProgressBar, TextArea } from '@replica/ui'
import type { RefObject } from 'react'
import type { Agenda } from '../agendaModel'
import { AgendaSummaryAside } from './agendaPrimitives'

type Props = {
  agenda: Agenda
  total: number
  budget: number
  over: number
  text: string
  busy: boolean
  suggesting: boolean
  conflict: boolean
  needsPrefill: boolean
  canNavigate: boolean
  preview: boolean
  previewRef: RefObject<HTMLTextAreaElement>
  error: string
  status: string
  copyStatus: string
  onTogglePreview: () => void
  onStartMeeting: () => void
  onCopy: () => void
  onToggleArchive: () => void
  onRequestDelete: () => void
  onReloadSaved: () => void
}

export function AgendaPreviewPanel({
  agenda,
  total,
  budget,
  over,
  text,
  busy,
  suggesting,
  conflict,
  needsPrefill,
  canNavigate,
  preview,
  previewRef,
  error,
  status,
  copyStatus,
  onTogglePreview,
  onStartMeeting,
  onCopy,
  onToggleArchive,
  onRequestDelete,
  onReloadSaved,
}: Props) {
  return (
    <AgendaSummaryAside className="ra-box ra-summary" aria-label="Бюджет времени и действия">
      <h2>Бюджет времени</h2>
      <p className="ra-budget">
        <strong>{total}</strong> / {budget || '—'} мин
      </p>
      <ProgressBar
        hideLabel
        height={14}
        tone={over ? 'amber' : 'pine'}
        aria-label="Использованное время"
        valueText={`${total} из ${budget || '—'} мин`}
        value={budget ? Math.min(total, budget) : 0}
        max={budget || 1}
      />
      <p className={over ? 'ra-balance ra-over' : 'ra-balance'} role="status">
        {!budget ? 'Укажите бюджет времени' : over ? `Превышение на ${over} мин` : `Осталось ${budget - total} мин`}
      </p>
      <div className="ra-summary-actions">
        <Button type="submit" className="ra-button" loading={busy && !conflict} disabled={busy || suggesting || conflict || needsPrefill}>
          Сохранить повестку
        </Button>
        {agenda.revision > 0 && canNavigate && (
          <Button type="button" variant="secondary" className="ra-alt" disabled={busy || suggesting} onClick={onStartMeeting}>
            Провести встречу по повестке
          </Button>
        )}
        <Button type="button" variant="secondary" className="ra-alt" disabled={needsPrefill} onClick={onCopy}>
          Скопировать повестку
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="ra-text-button"
          aria-expanded={preview}
          aria-controls="ra-preview"
          onClick={onTogglePreview}
        >
          {preview ? 'Скрыть предпросмотр' : 'Показать предпросмотр'}
        </Button>
        {agenda.revision > 0 && (
          <>
            <div className="ra-summary-divider" aria-hidden="true" />
            <Button type="button" variant="secondary" className="ra-alt" disabled={busy || suggesting} onClick={onToggleArchive}>
              {agenda.archived ? 'Восстановить из архива' : 'В архив'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="ra-alt ra-danger-btn"
              disabled={busy || suggesting}
              onClick={onRequestDelete}
            >
              Удалить повестку
            </Button>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {conflict && (
        <Button type="button" variant="secondary" className="ra-alt" onClick={onReloadSaved} disabled={busy}>
          Загрузить сохранённую версию
        </Button>
      )}
      {status && <p role="status">{status}</p>}
      {copyStatus && <p role="status">{copyStatus}</p>}
      <div id="ra-preview" hidden={!preview}>
        <TextArea label="Текст повестки" ref={previewRef} autosize={false} rows={10} value={text} readOnly />
      </div>
    </AgendaSummaryAside>
  )
}
