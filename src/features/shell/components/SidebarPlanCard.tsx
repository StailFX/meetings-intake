import type { MouseEvent } from 'react'
import { routeHref, sandbox } from '../../../releaseRuntime'
import type { SectionKey, ShellBilling } from '../model/types'
import { AudioLink } from '../styles/stageCards'

export function SidebarPlanCard({
  monetizationEnabled,
  billing,
  canViewTeam,
  writable,
  activeSection,
  onNavClick,
}: {
  monetizationEnabled: boolean
  billing?: ShellBilling
  canViewTeam: boolean
  writable: boolean
  activeSection: SectionKey
  onNavClick: (event: MouseEvent<HTMLAnchorElement>, href: string) => void
}) {
  const audioPath = '/meetings?source=audio'
  const hideAudioCta = activeSection === 'meetings' || activeSection === 'protocol'

  return (
    <>
      {!sandbox && monetizationEnabled && billing && canViewTeam && (
        <a
          className="rs-side-plan"
          href={routeHref('/team')}
          onClick={(event) => onNavClick(event, '/team')}
          title="Тариф и лимиты авторазборов команды"
        >
          <span className="rs-side-plan-row">
            <span>{billing.plan === 'team' ? 'Team' : 'Free'}</span>
            <span>{billing.monthlyRunsUsed} / {billing.monthlyRunsLimit}</span>
          </span>
          <span className="rs-side-plan-bar" aria-hidden="true">
            <i style={{ width: `${Math.min(100, Math.round((100 * billing.monthlyRunsUsed) / Math.max(1, billing.monthlyRunsLimit)))}%` }} />
          </span>
        </a>
      )}

      {!sandbox && writable && (
        <div className="rs-side-foot" data-hidden={hideAudioCta ? 'true' : undefined} aria-hidden={hideAudioCta ? true : undefined}>
          <AudioLink href={routeHref(audioPath)} tabIndex={hideAudioCta ? -1 : undefined} onClick={(event) => onNavClick(event, audioPath)}>
            Загрузить аудио
          </AudioLink>
        </div>
      )}
    </>
  )
}
