import { Button, ProgressBar } from '@replica/ui'
import type { TeamBilling, TeamPlan } from '../../../apiClient'
import { Panel } from '../../../GuestAccess'
import { formatPriceRub, pluralRuns } from '../model/links'

export function TeamBillingPanel({
  billing,
  freeLimit,
  teamLimit,
  teamPrice,
  isOwner,
  planBusy,
  planStatus,
  planError,
  onChangePlan,
}: {
  billing: TeamBilling
  freeLimit: number
  teamLimit: number
  teamPrice: number
  isOwner: boolean
  planBusy: boolean
  planStatus: string
  planError: string
  onChangePlan: (next: TeamPlan) => void
}) {
  const tiers = [
    {
      id: 'free' as const,
      name: 'Free',
      price: '0 ₽',
      desc: `${pluralRuns(freeLimit)} текста в месяц и сводка по одной выбранной встрече.`,
    },
    {
      id: 'team' as const,
      name: 'Team',
      price: formatPriceRub(teamPrice),
      desc: `${pluralRuns(teamLimit)} текста в месяц и общая сводка по всем встречам команды.`,
    },
  ] as const

  return (
    <Panel aria-labelledby="tm-plan-title">
      <div className="tm-plan-head">
        <h2 id="tm-plan-title">Тариф и лимиты</h2>
        <span className="tm-plan-badge" data-plan={billing.plan}>
          {billing.plan === 'team' ? 'Тариф Team' : 'Тариф Free'}
        </span>
      </div>
      <div className="tm-plan-usage">
        <p className="tm-plan-quota">
          Использовано авторазборов в этом месяце: <strong>{billing.monthlyRunsUsed}</strong> из {billing.monthlyRunsLimit}
        </p>
        <ProgressBar
          label="Квота авторазборов"
          value={billing.monthlyRunsUsed}
          max={Math.max(1, billing.monthlyRunsLimit)}
          valueText={`${billing.monthlyRunsUsed} из ${billing.monthlyRunsLimit}`}
          height={12}
          tone="auto"
        />
      </div>
      <div className="tm-plan-cards" role="group" aria-label="Выбор тарифа команды">
        {tiers.map(tier => {
          const active = billing.plan === tier.id
          return (
            <div key={tier.id} className="tm-plan-card" data-active={active ? 'true' : undefined}>
              <div className="tm-plan-card-head">
                <strong>{tier.name}</strong>
                <span className="tm-plan-price">{tier.price}</span>
              </div>
              <p className="tm-plan-desc">{tier.desc}</p>
              {isOwner && (
                <div className="tm-plan-action">
                  <Button
                    type="button"
                    size="sm"
                    variant={active ? 'secondary' : 'primary'}
                    aria-pressed={active}
                    disabled={active || planBusy}
                    loading={planBusy && !active}
                    onClick={() => onChangePlan(tier.id)}
                  >
                    {active ? 'Текущий тариф' : `Переключить на ${tier.name}`}
                  </Button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {!isOwner && <p className="tm-readonly-note">Изменять тариф может только владелец команды.</p>}
      {planStatus && <p className="tm-dialog-ok" role="status">{planStatus}</p>}
      {planError && <p className="tm-dialog-err" role="alert">{planError}</p>}
    </Panel>
  )
}
