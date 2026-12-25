import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const shellBaseCardsCss = css`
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
  .rs-error { border-color: ${workspaceColors.status.danger.border}; background: ${workspaceColors.status.danger.softAltBg}; }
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
  .rs-eyebrow-light { color: ${workspaceColors.border.banner}; }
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
