import { css } from '@emotion/react'
import { replicaTheme as theme, workspaceColors } from '../../../theme'

export const cardActionsCss = css`
  .access-alert {
    padding: 10px 14px;
    border-radius: 12px;
    background: ${workspaceColors.status.danger.softBg};
    border: 1px solid ${workspaceColors.status.danger.borderSoft};
    color: ${workspaceColors.status.danger.text};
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
