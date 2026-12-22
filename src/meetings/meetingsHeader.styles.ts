import { css } from '@emotion/react'
import { replicaTheme } from '../theme'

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
    background: #edf3ea;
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

  .replica-import .ri-sources [role="tablist"] {
    position: relative;
    gap: 4px;
    padding: 4px;
    background: #edf3ea;
    border: 0;
    border-radius: 14px;
  }

  .replica-import .ri-sources [role="tab"] {
    flex: 1;
    justify-content: center;
    min-height: 40px;
    padding: 8px 3px;
    border-radius: 10px;
  }
  .replica-import .ri-sources [role="tab"]::after { display: none; }
  .replica-import .ri-sources [role="tab"][aria-selected="true"] { background: var(--ri-pine); color: white; }

  @supports selector(:has(*)) {
    .replica-import .ri-sources [role="tablist"]::before {
      content: '';
      position: absolute;
      inset: 4px auto 4px 4px;
      width: calc((100% - 12px) / 2);
      border-radius: 10px;
      pointer-events: none;
      background: var(--ri-pine);
    }
    .replica-import .ri-sources [role="tablist"]:has(> :nth-child(3))::before { width: calc((100% - 16px) / 3); }
    .replica-import .ri-sources [role="tablist"]:has(> :nth-child(2)[aria-selected="true"])::before { transform: translateX(calc(100% + 4px)); }
    .replica-import .ri-sources [role="tablist"]:has(> :nth-child(3)[aria-selected="true"])::before { transform: translateX(calc(200% + 8px)); }
    .replica-import .ri-sources [role="tab"][aria-selected="true"] { background: transparent; }
    @media (prefers-reduced-motion: no-preference) {
      .replica-import .ri-sources [role="tablist"]::before {
        transition: transform ${replicaTheme.motion.enter} ${replicaTheme.motion.switchEase};
      }
    }
  }

  .replica-import .ri-sources [role="tab"]:focus-visible { outline: 2px solid var(--ri-pine-hover); outline-offset: 1px; }
`
