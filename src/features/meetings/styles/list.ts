import { css } from '@emotion/react'
import { replicaTheme, workspaceColors } from '../../../theme'

export const meetingsListStyles = css`
  .replica-import .ri-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 12px;
  }

  .replica-import .ri-list li {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
    padding: 12px 14px;
    margin: 0;
    border: 1px solid var(--ri-border);
    border-radius: 13px;
    background: ${replicaTheme.surfaceSoft};
    overflow-wrap: anywhere;
    transition:
      border-color 0.18s ease,
      background-color 0.18s ease,
      transform 0.18s var(--ri-ease),
      box-shadow 0.18s ease;
  }

  .replica-import .ri-list li:hover {
    border-color: var(--ri-border-strong);
    background: ${workspaceColors.surface.white};
    box-shadow: var(--ri-shadow-hover);
  }

  .replica-import .ri-list-body { display: grid; gap: 6px; min-width: 0; flex: 1; }

  .replica-import .ri-list a {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    color: var(--ri-ink);
    font-size: 14.5px;
    font-weight: 660;
    line-height: 1.3;
    text-decoration: none;
  }

  .replica-import .ri-list a:not(.ri-proto-quick)::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 13px;
  }

  .replica-import .ri-list li:hover a { color: var(--ri-pine); }
  .replica-import .ri-list-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }

  .replica-import .ri-date-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    background: ${workspaceColors.surface.listHover};
    color: var(--ri-pine);
    font-size: 11.5px;
    font-weight: 620;
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-seg-pill {
    display: inline-flex;
    align-items: center;
    color: var(--ri-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-list-arrow {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--ri-muted);
    font-size: 15px;
    font-weight: 600;
    flex-shrink: 0;
    transition: transform 0.18s var(--ri-ease), color 0.18s ease;
  }

  .replica-import .ri-list li:hover .ri-list-arrow { transform: translateX(4px); color: var(--ri-pine); }
`
