import { css } from '@emotion/react'
import { tokens } from '@replica/ui'
import { replicaTheme } from '../theme'

export const shellBaseCss = css`
  :root {
    --rs-ink: ${replicaTheme.ink};
    --rs-muted: ${replicaTheme.muted};
    --rs-paper: ${replicaTheme.paper};
    --rs-panel: ${replicaTheme.surface};
    --rs-line: ${replicaTheme.line};
    --rs-border: ${replicaTheme.border};
    --rs-border-strong: ${replicaTheme.borderStrong};
    --rs-shadow: ${replicaTheme.shadows.card};
    --rs-shadow-hover: ${replicaTheme.shadows.cardHover};
    --rs-pine: ${replicaTheme.pine};
    --rs-pine-hover: ${replicaTheme.pineHover};
    --rs-pine-dark: ${replicaTheme.pineDark};
    --rs-lime: ${replicaTheme.lime};
    --rs-lime-nav: ${replicaTheme.lime};
    --rs-amber: ${replicaTheme.amberDark};
    --rs-red: ${replicaTheme.red};
    --rs-ease: ${replicaTheme.motion.ease};
  }

  html, body {
    margin: 0;
    padding: 0;
    background: var(--rs-paper);
    color: var(--rs-ink);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    font-size: 15px;
    line-height: 1.5;
    overflow-x: clip;
    -webkit-font-smoothing: antialiased;
  }

  .rs-shell {
    --replica-sticky-height: 68px;
    --replica-page-title: ${tokens.font.pageTitle};
  }
  .rs-main :is(button, input, textarea, a, [tabindex]) {
    scroll-margin-block: calc(var(--replica-sticky-height) + 12px) 16px;
  }
  .rs-shell .rs-skip {
    position: fixed;
    z-index: 40;
    top: 8px;
    left: 12px;
    padding: 12px 16px;
    background: var(--rs-lime);
    color: var(--rs-pine-dark);
    border-radius: 10px;
    transform: translateY(-150%);
  }
  .rs-shell .rs-skip:focus { transform: none; }
  .rs-shell, .rs-shell * { box-sizing: border-box; }
  .rs-num { font-variant-numeric: tabular-nums; }
  .rs-sr-only {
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

  .rs-card {
    background: var(--rs-panel);
    border: 1px solid var(--rs-border);
    border-radius: 16px;
    padding: 24px;
    min-width: 0;
    box-shadow: var(--rs-shadow);
    transition: border-color 0.18s ease, box-shadow 0.2s ease, transform 0.2s var(--rs-ease);
  }
  .rs-sandbox-protocol h1,
  .rs-disabled-section h1 {
    margin: 0 0 8px;
    font-size: clamp(24px, 3vw, 32px);
    letter-spacing: -0.04em;
  }
  .rs-error { border-color: #d6968a; background: #fff8f6; }
  .rs-error h2 { color: var(--rs-red); margin-bottom: 8px; }
  .rs-pagehead {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 24px;
  }
  .rs-eyebrow {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    line-height: 1.4;
    text-transform: uppercase;
    color: var(--rs-muted);
  }
  .rs-eyebrow-light { color: #c7e9b4; }
  .rs-muted { color: var(--rs-muted); font-size: 13.5px; }
  .rs-link-btn {
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--rs-pine);
    font: inherit;
    font-size: 14px;
    font-weight: 640;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    cursor: pointer;
    text-align: left;
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }
  .rs-link-btn:hover { color: var(--rs-pine-hover); text-decoration-color: var(--rs-pine-hover); }
  .rs-row-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 16px; }
  .rs-back-row { margin-bottom: 16px; }
  .rs-empty-box { max-width: 640px; }
`
