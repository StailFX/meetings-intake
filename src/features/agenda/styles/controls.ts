import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const agendaControlsStyles = css`
  .replica-agenda :is(.ra-button, .ra-alt, .ra-text-button) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    max-width: 100%;
    white-space: normal;
    min-height: 40px;
    padding: 9px 14px;
    border: 1.5px solid transparent;
    border-radius: 10px;
    font-size: 13.5px;
    font-weight: 640;
    line-height: 1.25;
    text-decoration: none;
    cursor: pointer;
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease,
      transform 0.16s var(--ra-ease),
      box-shadow 0.16s ease;
  }

  .replica-agenda .ra-button {
    color: white;
    background: var(--ra-pine);
    border-color: var(--ra-pine);
  }

  .replica-agenda .ra-button:hover:not(:disabled) {
    background: var(--ra-pine-hover);
    border-color: var(--ra-pine-hover);
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  .replica-agenda .ra-button:active:not(:disabled) { transform: scale(0.985); }

  .replica-agenda .ra-alt {
    color: var(--ra-pine);
    border-color: ${workspaceColors.border.control};
    background: ${workspaceColors.surface.white};
  }

  .replica-agenda .ra-alt:hover:not(:disabled) {
    background: ${workspaceColors.surface.pillHover};
    border-color: ${workspaceColors.border.controlHover};
    transform: translateY(-1px);
    box-shadow: 0 4px 12px -6px rgba(16, 63, 54, 0.16);
  }

  .replica-agenda .ra-alt:active:not(:disabled) { transform: scale(0.985); }

  .replica-agenda .ra-text-button {
    color: var(--ra-pine);
    background: transparent;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
  }

  .replica-agenda .ra-text-button:hover { color: var(--ra-pine-hover); text-decoration-color: var(--ra-pine-hover); }
  .replica-agenda button:disabled { opacity: 0.48; cursor: default; }
  .replica-agenda .ra-actions { display: flex; flex-wrap: wrap; gap: 10px; }
`
