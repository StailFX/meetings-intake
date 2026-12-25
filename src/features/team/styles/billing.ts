import { css } from '@emotion/react'
import { replicaTheme as theme, workspaceColors } from '../../../theme'

export const teamBillingCss = css`
  .tm-plan-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }
  .tm-plan-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: ${workspaceColors.status.success.bg};
    color: ${workspaceColors.status.success.ink};
  }
  .tm-plan-badge[data-plan='free'] { background: ${workspaceColors.surface.mutedPill}; color: ${workspaceColors.ink.muted}; }
  .tm-plan-usage { display: grid; gap: 8px; }
  .tm-plan-quota { margin: 0; font-size: 14px; color: ${theme.ink}; font-variant-numeric: tabular-nums; }
  .tm-plan-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .tm-plan-card {
    display: grid;
    gap: 6px;
    padding: 14px 16px;
    border-radius: 14px;
    border: 1.5px solid ${theme.border};
    background: ${workspaceColors.surface.soft};
    text-align: left;
    align-content: start;
    transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  }
  .tm-plan-card[data-active='true'] {
    border-color: ${theme.pine};
    background: ${workspaceColors.surface.planTint};
    box-shadow: 0 6px 18px -12px rgba(16, 63, 54, 0.32);
  }
  .tm-plan-card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .tm-plan-card-head strong { font-size: 16px; color: ${theme.ink}; }
  .tm-plan-price { font-size: 13px; font-weight: 650; color: ${theme.pine}; }
  .tm-plan-desc { margin: 0; font-size: 13px; line-height: 1.45; color: ${theme.muted}; }
  .tm-plan-action { margin-top: 6px; justify-self: start; }

  @media (max-width: 780px) {
    .tm-member-row { grid-template-columns: minmax(0, 1fr) auto; }
    .tm-member-actions { grid-column: 1 / -1; justify-content: flex-start; }
  }
  @media (max-width: 680px) {
    gap: 16px;
    .tm-invite-form, .tm-rename-form, .tm-plan-cards { grid-template-columns: minmax(0, 1fr); }
  }
`
