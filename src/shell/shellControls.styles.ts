import { css } from '@emotion/react'
import { waveBreatheKeyframes } from '../theme'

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

  .rs-hero-meta { color: #d9edd9; font-size: 13.5px; margin-top: 10px; }
  .rs-hero-wave {
    position: absolute;
    inset: 16% 26px 16% auto;
    z-index: -1;
    width: 120px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    opacity: 0.72;
  }
  .rs-hero-wave i {
    display: block;
    width: 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, #d8f6a2 0%, rgba(185, 223, 135, 0.45) 100%);
    transform-origin: center;
    animation: ${waveBreatheKeyframes} 4.2s ease-in-out infinite;
  }
  .rs-hero-wave i:nth-child(2n) { animation-delay: 0.45s; }
  .rs-hero-wave i:nth-child(3n) { animation-delay: 0.9s; }
  .rs-hero-wave i:nth-child(5n) { animation-delay: 1.35s; }

  .rs-meeting-grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
    gap: 16px;
  }
  .rs-meeting-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }
  .rs-pill {
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 11.5px;
    font-weight: 680;
    background: #e7f0e4;
    color: var(--rs-pine);
  }
  .rs-pill-lime { background: var(--rs-lime); color: #0f342c; }
`
