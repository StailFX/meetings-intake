import { css } from '@emotion/react'
import { replicaTheme, workspaceColors } from '../../../theme'

export const meetingsTabsStyles = css`
  .replica-import .ri-plan-alert {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    margin-top: 12px;
    padding: 12px 14px;
    border-radius: 12px;
    background: ${workspaceColors.status.warning.tabBg};
    border: 1px solid rgba(200, 132, 29, 0.28);
    color: ${workspaceColors.status.warning.tabInk};
    font-size: 13.5px;
    line-height: 1.45;
  }

  .replica-import .ri-agenda-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    margin-bottom: 14px;
    padding: 10px 14px;
    border-radius: 12px;
    background: ${workspaceColors.surface.tabActive};
    border: 1px solid rgba(16, 63, 54, 0.16);
    color: var(--ri-pine);
    font-size: 13.5px;
  }

  .replica-import .ri-sources [role="tablist"] {
    position: relative;
    gap: 4px;
    padding: 4px;
    background: ${workspaceColors.surface.badge};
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
