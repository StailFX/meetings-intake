import { css } from '@emotion/react'
import { shimmerKeyframes, workspaceColors } from '../../../theme'

export const meetingsSegmentsStyles = css`
  .replica-import .ri-segments { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 12px; }

  .replica-import .ri-segments li {
    padding: 12px 16px;
    margin: 0;
    border: 1px solid var(--ri-border);
    border-radius: 13px;
    background: ${workspaceColors.surface.paper};
    overflow-wrap: anywhere;
    transition: border-color 0.16s ease, background-color 0.16s ease;
  }

  .replica-import .ri-segments li:hover { border-color: var(--ri-border-strong); background: ${workspaceColors.surface.white}; }

  .replica-import .ri-segments small {
    display: inline-block;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    color: var(--ri-muted);
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-segments p { margin: 4px 0 2px; color: var(--ri-ink); white-space: pre-wrap; }

  .replica-import .ri-segments .ri-segment-link {
    justify-self: start;
    justify-content: center;
    min-height: 44px;
    max-width: 100%;
    margin-top: 10px;
    padding: 8px 14px;
    font-size: 13px;
    line-height: 1.4;
    text-decoration: none;
    white-space: normal;
  }

  .replica-import .ri-segment-link svg { display: block; }

  .replica-import blockquote {
    margin: 12px 0;
    padding: 12px 16px;
    border-inline-start: 4px solid var(--ri-pine);
    border-radius: 0 10px 10px 0;
    background: var(--ri-paper);
    color: var(--ri-ink);
    white-space: pre-wrap;
  }

  .replica-import .ri-skeleton-list, .replica-import .ri-skeleton-stack { display: grid; gap: 12px; }
  .replica-import .ri-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }
  .replica-import .ri-skel-row { height: 58px; border-radius: 12px; }
  .replica-import .ri-skel-title { width: 56%; height: 28px; }
  .replica-import .ri-skel-sub { width: 34%; height: 16px; }

  @media (max-width: 960px) {
    .replica-import .ri-workspace-grid { grid-template-columns: minmax(0, 1fr); }
    .replica-import .ri-saved-card { position: static; }
  }

  @media (max-width: 600px) {
    main.replica-import { padding: 16px 12px 32px; }
    .replica-import .ri-workspace-grid { gap: 16px; }
    .replica-import .ri-pagehead { margin-bottom: 20px; }
    .replica-import .ri-protocol-controls { display: grid; grid-template-columns: minmax(0, 1fr); }
    .replica-import .ri-card { margin-bottom: 16px; padding: 16px; }
    .replica-import .ri-grid-2 { grid-template-columns: minmax(0, 1fr); }
    .replica-import input, .replica-import textarea { font-size: 16px; }
    .replica-import .ri-actions { flex-direction: column; align-items: stretch; }
    .replica-import .ri-actions button { width: 100%; min-height: 42px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .replica-import .ri-sources [role="tablist"]::before { transition: none !important; }
    .replica-import .ri-skeleton, .replica-import [role="progressbar"] > * { animation: none !important; }
    .replica-import *, .replica-import *::before, .replica-import *::after { transition-duration: 0.01ms !important; }
  }
`
