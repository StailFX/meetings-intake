import styled from '@emotion/styled'
import { replicaTheme as theme, workspaceColors } from '../../../theme'
import { teamBillingCss } from './billing'

export const TeamLayout = styled.section`
  display: grid;
  gap: 20px;
  grid-template-columns: minmax(0, 1fr);
  header p { margin: 0 0 8px; }
  h1 {
    margin: 0;
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
    line-height: 1.12;
    letter-spacing: -0.045em;
    overflow-wrap: anywhere;
  }
  .tm-head-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
  }
  .tm-rename-form { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 12px; align-items: end; }
  .tm-invite-form { display: grid; grid-template-columns: minmax(0, 1fr) 188px auto; gap: 16px; align-items: end; }
  .tm-member-row { grid-template-columns: minmax(0, 1fr) 188px auto; }
  .tm-member-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
  .tm-member-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
  .tm-task-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    background: ${workspaceColors.surface.hover};
    color: ${theme.pine};
  }
  .tm-readonly-note { font-size: 14px; color: ${theme.muted}; }
  .tm-invites-section { display: grid; gap: 12px; border-top: 1px solid ${theme.border}; padding-top: 18px; }
  .tm-invites-section h3 { margin: 0; font-size: 15px; font-weight: 640; color: ${theme.ink}; }
  .tm-invite-list { display: grid; gap: 10px; }
  .tm-invite-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid ${theme.border};
    background: ${workspaceColors.surface.soft};
  }
  .tm-invite-info { display: grid; gap: 3px; min-width: 0; }
  .tm-invite-primary { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; }
  .tm-invite-sub { font-size: 12.5px; color: ${theme.muted}; }
  .tm-invite-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .tm-status-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
  }
  .tm-status-badge[data-status='active'] { background: ${workspaceColors.status.success.bg}; color: ${workspaceColors.status.success.ink}; }
  .tm-status-badge[data-status='used'] { background: ${workspaceColors.surface.mutedChip}; color: ${workspaceColors.ink.mutedAlt}; }
  .tm-status-badge[data-status='expired'] { background: ${workspaceColors.status.warning.bg}; color: ${workspaceColors.status.warning.ink}; }
  .tm-status-badge[data-status='revoked'] { background: ${workspaceColors.status.danger.bg}; color: ${workspaceColors.status.danger.ink}; }
  .tm-link-box {
    display: grid;
    gap: 10px;
    padding: 14px;
    border-radius: 12px;
    background: ${workspaceColors.surface.cardMuted};
    border: 1px solid ${workspaceColors.border.soft};
  }
  .tm-link-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  ${teamBillingCss}
`
