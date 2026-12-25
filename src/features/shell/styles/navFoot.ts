import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const shellNavFootCss = css`
  .rs-side-plan {
    display: grid;
    gap: 5px;
    margin-top: 14px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: ${workspaceColors.nav.foot};
    text-decoration: none;
    font-size: 12px;
    transition: background-color 160ms ease, border-color 160ms ease;
  }
  .rs-side-plan:hover { background: rgba(255, 255, 255, 0.12); border-color: rgba(216, 246, 162, 0.4); }
  .rs-side-plan-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-weight: 640; font-variant-numeric: tabular-nums; }
  .rs-side-plan-bar { height: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.16); overflow: hidden; }
  .rs-side-plan-bar > i { display: block; height: 100%; border-radius: 999px; background: var(--rs-lime); transition: width 220ms var(--rs-ease); }

  .rs-side-foot {
    margin-top: auto;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    padding: 14px 8px 0;
    color: ${workspaceColors.nav.footMuted};
    font-size: 12px;
    display: grid;
    gap: 10px;
    transition: opacity 360ms cubic-bezier(0.22, 0.61, 0.26, 1), visibility 0s linear 0s;
  }
  .rs-side-foot[data-hidden="true"] {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 220ms ease-out, visibility 0s linear 220ms;
  }
`
