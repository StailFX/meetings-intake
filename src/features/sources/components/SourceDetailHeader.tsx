import { ActionPill, Button, ButtonBase } from '@replica/ui'
import type { SourcePayload } from '../../../apiClient'
import { formatSourceDate, pluralizeRu, type readReturnRoute } from '../model/format'
import type { SourceLinkBuilder } from '../model/types'
import { SourcesHero } from '../styles/cards'
import { SourcesSkeletonBar } from '../styles/dialogs'

type Props = {
  listPath: '/meetings' | '/sources'
  returnTo: ReturnType<typeof readReturnRoute>
  source: SourcePayload | null
  evidenceError?: string
  error: string
  notice: string
  navigate: (path: string) => void
  link: SourceLinkBuilder
  onRetry: () => void
}

export function SourceDetailHeader({
  listPath,
  returnTo,
  source,
  evidenceError,
  error,
  notice,
  navigate,
  link,
  onRetry,
}: Props) {
  return (
    <>
      <div className="rs-back-row">
        {returnTo && <ActionPill {...link(returnTo.path)}>← Вернуться к {returnTo.label}</ActionPill>}
        <ButtonBase type="button" className="rs-link-btn" onClick={() => navigate(listPath)}>
          {returnTo ? 'Все встречи' : '← Все встречи'}
        </ButtonBase>
      </div>

      {(error || evidenceError) && (
        <div className="rs-card rs-error" role="alert">
          <h2>{source && !evidenceError ? 'Не удалось обновить реплики' : 'Реплика недоступна'}</h2>
          <p>{error || evidenceError}</p>
          <div className="rs-row-actions">
            {(!source || evidenceError) && (
              <Button type="button" variant="secondary" onClick={() => navigate(listPath)}>К списку встреч</Button>
            )}
            <Button type="button" onClick={onRetry}>Повторить</Button>
          </div>
        </div>
      )}

      {!source && !error && !evidenceError && (
        <div role="status" className="rs-card rs-loading" aria-busy="true">
          <div className="rs-skel-head">
            <SourcesSkeletonBar className="rs-skeleton rs-skel-eyebrow" />
            <SourcesSkeletonBar className="rs-skeleton rs-skel-title" />
          </div>
          <div className="rs-skel-stack">
            <SourcesSkeletonBar className="rs-skeleton rs-skel-line" />
            <SourcesSkeletonBar className="rs-skeleton rs-skel-line" />
            <SourcesSkeletonBar className="rs-skeleton rs-skel-line rs-skel-short" />
          </div>
          <span className="rs-sr-only">Загружаем реплики встречи…</span>
        </div>
      )}

      {source && (
        <>
          <SourcesHero className="rs-hero">
            <p className="rs-eyebrow rs-eyebrow-light">Источники · {formatSourceDate(source.meeting.meetingDate)}</p>
            <h1>{source.meeting.title}</h1>
            <p className="rs-hero-meta rs-num">
              Текстовая расшифровка · {pluralizeRu(source.segments.length, 'реплика', 'реплики', 'реплик')}
            </p>
            <div className="rs-hero-wave" aria-hidden="true">
              {[22, 42, 28, 64, 48, 82, 56, 74, 38, 60, 44, 26].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
            </div>
          </SourcesHero>

          {notice && (
            <div className="rs-card" role="status" style={{ marginBottom: 16, padding: '12px 16px', background: '#eff7e8', borderColor: '#cce3be', color: '#173c2b' }}>
              {notice}
            </div>
          )}
        </>
      )}
    </>
  )
}
