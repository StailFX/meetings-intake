import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const meetingsHeaderStyles = css`
  .replica-import .ri-workspace-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(290px, 0.85fr);
    gap: 20px;
    align-items: start;
    min-width: 0;
  }

  .replica-import .ri-form-col, .replica-import .ri-list-col { min-width: 0; }
  .replica-import .ri-saved-card { position: sticky; top: 88px; }

  .replica-import .ri-card {
    margin-block: 0 20px;
    padding: 24px;
    border: 1px solid var(--ri-border);
    border-radius: 16px;
    background: var(--ri-panel);
    box-shadow: var(--ri-shadow);
    min-width: 0;
  }

  .replica-import .ri-workspace-grid .ri-card:last-child { margin-bottom: 0; }
  .replica-import .ri-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }
  .replica-import .ri-card-head h2 { margin: 0; }

  .replica-import .ri-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    padding: 2px 9px;
    border-radius: 999px;
    background: ${workspaceColors.surface.badge};
    color: var(--ri-pine);
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .replica-import fieldset { display: grid; gap: 16px; min-width: 0; margin: 0; border: 0; padding: 0; }
  .replica-import legend {
    margin-bottom: 16px;
    padding: 0;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.03em;
    color: var(--ri-ink);
  }

  .replica-import .ri-grid-2 {
    display: grid;
    align-items: start;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: 16px;
    min-width: 0;
  }

  .replica-import .ri-stack { display: grid; gap: 16px; min-width: 0; }
  .replica-import button[aria-haspopup], .replica-import [role="tab"] { appearance: none; }
  .replica-import .ri-sources, .replica-import .ri-stack > *, .replica-import .ri-segments > li { min-width: 0; }
`
