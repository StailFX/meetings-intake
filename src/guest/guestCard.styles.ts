import { css } from '@emotion/react'
import { replicaTheme as theme } from '../theme'
import { accessSwap } from './guest.styles'

export const guestCardCss = css`
  .access-card {
    width: min(100%, 448px);
    min-width: 0;
    justify-self: center;
    background: #fdfefb;
    padding: clamp(24px, 4vw, 36px);
    border-radius: 24px;
    border: 1px solid rgba(216, 246, 162, 0.18);
    box-shadow:
      0 32px 72px -20px rgba(3, 18, 15, 0.58),
      0 12px 28px -12px rgba(3, 18, 15, 0.32),
      inset 0 1px 0 rgba(255, 255, 255, 0.92);
    gap: 20px;
  }

  .access-card-head,
  .access-head-swap {
    display: grid;
    gap: 8px;
  }

  .access-extra-fields {
    display: grid;
    gap: 14px;
    min-width: 0;
  }

  @media (prefers-reduced-motion: no-preference) {
    .access-head-swap[data-swapped='true'],
    .access-extra-fields[data-swapped='true'],
    .access-footer[data-swapped='true'] {
      animation: ${accessSwap} 340ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
    }
  }

  .access-card-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 18px;
    font-weight: 720;
    letter-spacing: -0.04em;
    color: ${theme.ink};
    margin-bottom: 4px;
  }

  .access-card h1 {
    font-size: clamp(24px, 2.5vw, 28px);
    font-weight: 720;
    letter-spacing: -0.04em;
    line-height: 1.15;
    color: ${theme.ink};
  }
  .access-card h1:focus-visible { outline: 2px solid ${theme.pine}; outline-offset: 4px; border-radius: 6px; }

  .access-subtitle { font-size: 14px; line-height: 1.5; color: ${theme.muted}; }
  .access-card form { grid-template-columns: minmax(0, 1fr); gap: 14px; }

  .access-alert {
    padding: 10px 14px;
    border-radius: 12px;
    background: #fff3f1;
    border: 1px solid #f0c9c3;
    color: #a52922;
    font-size: 13.5px;
    line-height: 1.45;
    font-weight: 520;
  }

  .access-submit {
    margin-top: 6px;
    min-height: 46px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 640;
    letter-spacing: -0.01em;
    box-shadow: 0 10px 22px -12px rgba(16, 63, 54, 0.55);
  }

  .access-help-note { margin: -4px 0 0; font-size: 12.5px; line-height: 1.45; color: ${theme.muted}; }

  .access-footer {
    border-top: 1px solid rgba(16, 63, 54, 0.1);
    padding-top: 16px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 4px 8px;
    font-size: 13.5px;
    color: ${theme.muted};
  }

  .access-switch-btn {
    color: ${theme.pine};
    font-size: 13.5px;
    font-weight: 660;
    min-height: 36px;
    padding: 4px 6px;
    border-radius: 8px;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.34);
    transition: color 150ms ease, text-decoration-color 150ms ease, background-color 150ms ease;
  }
  .access-switch-btn:hover:not(:disabled) {
    color: ${theme.pineHover};
    text-decoration-color: ${theme.pineHover};
    background: rgba(16, 63, 54, 0.05);
  }
  .access-switch-btn:focus-visible { outline: 2px solid ${theme.pine}; outline-offset: 2px; }
`
