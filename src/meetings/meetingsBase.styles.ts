import { css } from '@emotion/react'
import { replicaTheme } from '../theme'

export const meetingsBaseStyles = css`
  .replica-import {
    --ri-ink: ${replicaTheme.ink};
    --ri-muted: ${replicaTheme.muted};
    --ri-paper: ${replicaTheme.paper};
    --ri-panel: ${replicaTheme.surface};
    --ri-line: ${replicaTheme.line};
    --ri-border: ${replicaTheme.border};
    --ri-border-strong: ${replicaTheme.borderStrong};
    --ri-shadow: ${replicaTheme.shadows.card};
    --ri-shadow-hover: ${replicaTheme.shadows.cardHover};
    --ri-pine: ${replicaTheme.pine};
    --ri-pine-hover: ${replicaTheme.pineHover};
    --ri-red: ${replicaTheme.red};
    --ri-ease: ${replicaTheme.motion.ease};
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    font: 15px/1.5 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    color: var(--ri-ink);
  }

  main.replica-import { max-width: 1180px; padding: 2rem 1.25rem; margin: 0 auto; }
  section.replica-import { padding: 0; margin: 0; }
  .replica-import *, .replica-import *::before, .replica-import *::after { box-sizing: border-box; }
  .replica-import .ri-pagehead { margin-bottom: 24px; }

  .replica-import .ri-eyebrow {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ri-muted);
  }

  .replica-import h1 {
    margin: 0;
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
    line-height: 1.12;
    letter-spacing: -0.045em;
    font-weight: 700;
    color: var(--ri-ink);
    overflow-wrap: anywhere;
  }

  .replica-import h2 {
    margin: 0 0 16px;
    font-size: 20px;
    line-height: 1.25;
    letter-spacing: -0.03em;
    color: var(--ri-ink);
  }

  .replica-import p { margin: 6px 0 0; }
  .replica-import .ri-pagehead .ri-muted { margin-top: 8px; }
  .replica-import .ri-muted { color: var(--ri-muted); font-size: 14px; font-variant-numeric: tabular-nums; }
  .replica-import .ri-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .replica-import .ri-back { margin: 0 0 12px; }
  .replica-import a {
    color: var(--ri-pine);
    font-weight: 620;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }
  .replica-import a:hover { color: var(--ri-pine-hover); text-decoration-color: var(--ri-pine-hover); }
  .replica-import .ri-back a { font-size: 14px; font-weight: 640; }
  .replica-import .ri-back a, .replica-import .ri-protocol-link a { display: inline-flex; align-items: center; min-height: 40px; }

  .replica-import .ri-plan-alert {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    margin-top: 12px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #fef4e2;
    border: 1px solid rgba(200, 132, 29, 0.28);
    color: #8a560f;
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
    background: #eff6ec;
    border: 1px solid rgba(16, 63, 54, 0.16);
    color: var(--ri-pine);
    font-size: 13.5px;
  }
`
