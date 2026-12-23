import { css } from '@emotion/react'
import { viewEnterKeyframes } from '../../../theme'

export const sourcesSurfaceLayoutCss = css`
  min-width: 0;

  h1 {
    margin: 0;
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
    line-height: 1.12;
    letter-spacing: -0.045em;
  }

  h2 {
    margin: 0 0 12px;
    font-size: 20px;
    line-height: 1.25;
    letter-spacing: -0.03em;
  }

  h3 {
    margin: 0 0 8px;
    font-size: 14.5px;
  }

  p { margin: 8px 0 0; }
  .rs-eyebrow { margin: 0 0 8px; }
  .rs-pagehead .rs-muted { font-size: 14px; }
  .rs-box-head h2, .rs-meeting-card h2 { margin: 0; }
  .rs-meeting-card .rs-muted { font-size: 13px; }
  .rs-box-head { flex-wrap: wrap; }
  .rs-meeting-top, .rs-meeting-card, .rs-source-aside { overflow-wrap: anywhere; }
  .rs-meeting-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    gap: 20px;
    @media (prefers-reduced-motion: no-preference) {
      &[data-animate] {
        animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
      }
    }
  }
  .rs-linked-group { padding-top: 16px; margin-top: 16px; }
  .rs-linked-list li { padding: 0; gap: 0; }
  .rs-linked-list li:hover { transform: none; }
  .rs-related {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    align-items: center;
    border-radius: 11px;
    padding: 12px 14px;
    color: var(--rs-pine);
    text-decoration: none;
    font-size: 14px;
  }
  .rs-related .rs-muted { grid-column: 1; font-size: 13px; }
  .rs-related svg { grid-area: 1 / 2 / 3 / 3; }
  .rs-related:focus-visible { outline: 3px solid var(--rs-pine); outline-offset: 2px; }
  .rs-back-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 16px; margin: 0 0 16px; }
  .rs-back-row .rs-link-btn, .rs-back-row a { min-height: 44px; }
`
