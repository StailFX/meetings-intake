import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const agendaFiltersStyles = css`
  .replica-agenda .ra-saved {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    justify-items: start;
  }

  .replica-agenda .ra-saved > :is(.ra-list, .ra-skeleton-stack) { width: 100%; margin: 0; }
  .replica-agenda .ra-saved-head {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }

  .replica-agenda .ra-group-title {
    margin: 4px 0 -8px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ra-muted);
  }

  .replica-agenda .ra-filter-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .replica-agenda .ra-filter-pill {
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid var(--ra-border);
    background: ${workspaceColors.surface.pill};
    color: var(--ra-muted);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
  }
  .replica-agenda .ra-filter-pill[aria-pressed='true'] { background: var(--ra-pine); border-color: var(--ra-pine); color: ${workspaceColors.surface.white}; }

  .replica-agenda .ra-lead-chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
  .replica-agenda .ra-lead-chip {
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--ra-border);
    background: ${workspaceColors.surface.white};
    color: var(--ra-pine);
    font-size: 12px;
    font-weight: 560;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease;
  }
  .replica-agenda .ra-lead-chip[aria-pressed='true'] { background: ${workspaceColors.surface.active}; border-color: var(--ra-pine); font-weight: 660; }

  .replica-agenda .ra-archived-badge {
    display: inline-flex;
    align-items: center;
    margin-left: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 650;
    background: ${workspaceColors.surface.mutedChip};
    color: ${workspaceColors.ink.muted};
    vertical-align: middle;
  }

  .replica-agenda .ra-summary-divider { width: 100%; height: 1px; background: var(--ra-border); margin: 4px 0; }
  .replica-agenda .ra-danger-btn { color: ${workspaceColors.status.danger.text}; border-color: rgba(185, 56, 44, 0.28); }
  .replica-agenda .ra-danger-btn:hover:not(:disabled) { background: ${workspaceColors.status.danger.pillBg}; border-color: rgba(185, 56, 44, 0.45); }
`
