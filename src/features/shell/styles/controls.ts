import { css } from '@emotion/react'

export const shellControlsCss = css`
  .rs-crumb {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: 13px;
    color: var(--rs-muted);
    .rs-crumb-root {
      max-width: min(28vw, 320px);
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }
  }
  .rs-crumb-sep { opacity: 0.45; }
  .rs-crumb strong { color: var(--rs-ink); font-weight: 640; }

  .rs-top-controls { display: flex; align-items: center; gap: 10px; }

  .rs-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    background: var(--rs-pine);
    color: var(--rs-lime);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.02em;
    flex-shrink: 0;
    box-shadow: 0 2px 8px -2px rgba(16, 63, 54, 0.35);
  }

  .rs-role {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--rs-muted);
  }
  .rs-shell button[role="combobox"] { appearance: none; }
  .rs-role > div { width: 180px; }
  .rs-mobile-role { display: none; }

  .rs-shell :is(a, button, select, input, textarea):focus-visible {
    outline: 2px solid var(--rs-pine);
    outline-offset: 2px;
  }
  .rs-side :is(a, button):focus-visible {
    outline-color: var(--rs-lime);
    outline-offset: -3px;
    &.rs-nav-on { outline-color: var(--rs-pine); }
  }
`
