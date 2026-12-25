import { css } from '@emotion/react'
import { replicaTheme, shimmerKeyframes, workspaceColors } from '../../../theme'

export const shellSourcesCss = css`
  .rs-source-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.65fr) minmax(270px, 1fr);
    gap: 20px;
    align-items: start;
  }

  .rs-box-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
  }

  .rs-count {
    border-radius: 999px;
    padding: 4px 11px;
    background: ${workspaceColors.surface.badge};
    color: var(--rs-muted);
    font-size: 12px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .rs-segments { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .rs-segment-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    margin-bottom: 6px;
  }
  .rs-stamp {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 6px;
    background: rgba(16, 63, 54, 0.07);
    color: var(--rs-muted);
    font-variant-numeric: tabular-nums;
  }
  .rs-time { font-size: 12px; color: var(--rs-muted); font-variant-numeric: tabular-nums; }
  .rs-seg-focus { margin-left: auto; font-size: 12px; font-weight: 560; color: var(--rs-muted); }
  .rs-segment-text { margin: 0; line-height: 1.6; overflow-wrap: anywhere; }
  .rs-mark {
    background: ${replicaTheme.lime};
    color: ${workspaceColors.ink.pineDark};
    padding: 1px 5px;
    border-radius: 5px;
    box-shadow: inset 0 -1px 0 rgba(16, 63, 54, 0.2);
  }

  .rs-source-aside { display: grid; gap: 14px; min-width: 0; }
  .rs-linked-group { margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(16, 63, 54, 0.1); }
  .rs-linked-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .rs-linked-list li {
    display: grid;
    gap: 3px;
    padding: 10px 12px;
    border-radius: 11px;
    background: ${workspaceColors.surface.tintSoft};
    border: 1px solid rgba(16, 63, 54, 0.08);
    transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s var(--rs-ease);
  }
  .rs-linked-list li:hover {
    border-color: rgba(16, 63, 54, 0.2);
    background: ${workspaceColors.surface.sourceTint};
    transform: translateY(-1px);
  }

  .rs-loading { display: grid; gap: 16px; }
  .rs-loading-label { margin: 0; font-size: 13px; }
  .rs-skel-head { display: grid; gap: 10px; }
  .rs-skel-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
  .rs-skel-stack { display: grid; gap: 10px; }
  .rs-skel-card { display: grid; gap: 12px; min-height: 168px; }
  .rs-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }
  .rs-skel-eyebrow { width: 110px; height: 14px; border-radius: 999px; }
  .rs-skel-title { width: 58%; height: 28px; }
  .rs-skel-line { width: 100%; height: 16px; }
  .rs-skel-short { width: 64%; }
  .rs-skel-block { width: 100%; height: 110px; border-radius: 12px; }
`
