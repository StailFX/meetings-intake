import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const meetingsFormStyles = css`
  .replica-import .ri-details { container-type: inline-size; padding-top: 16px; border-top: 1px solid var(--ri-line); }
  @container (max-width: 475px) {
    .replica-import .ri-grid-2 { grid-template-columns: minmax(0, 1fr); }
  }

  .replica-import .ri-stack > p { margin: 0; }
  .replica-import .ri-stack > .ri-segments li { display: grid; gap: 8px; grid-template-columns: minmax(0, 1fr); }

  .replica-import .ri-file-name {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    max-width: 100%;
    padding: 3px 10px;
    border-radius: 999px;
    background: ${workspaceColors.surface.focus};
    color: var(--ri-pine);
    font-size: 12.5px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 9px 16px;
    border: 1.5px solid ${workspaceColors.border.control};
    border-radius: 10px;
    background: ${workspaceColors.surface.white};
    color: var(--ri-pine);
    font: inherit;
    font-size: 13.5px;
    font-weight: 640;
    line-height: 1.25;
    cursor: pointer;
    transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease, transform 0.16s var(--ri-ease), box-shadow 0.16s ease;
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button):hover:not(:disabled) {
    background: ${workspaceColors.surface.pillHover};
    border-color: ${workspaceColors.border.controlHover};
    transform: translateY(-1px);
    box-shadow: 0 4px 12px -6px rgba(16, 63, 54, 0.18);
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button):active:not(:disabled) { transform: scale(0.985); }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button)[type="submit"],
  .replica-import button.ri-primary {
    background: var(--ri-pine);
    border-color: var(--ri-pine);
    color: ${workspaceColors.surface.white};
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button)[type="submit"]:hover:not(:disabled),
  .replica-import button.ri-primary:hover:not(:disabled) {
    background: var(--ri-pine-hover);
    border-color: var(--ri-pine-hover);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button):disabled { cursor: default; opacity: 0.55; }
  .replica-import :focus-visible { outline: 3px solid rgba(16, 63, 54, 0.35); outline-offset: 2px; }
  .replica-import [role="alert"] { color: var(--ri-red); font-size: 13px; font-weight: 560; }
  .replica-import [role="status"] { color: var(--ri-muted); font-size: 13.5px; }
  .replica-import .ri-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 4px; }

  .replica-import .ri-ready, .replica-import .ri-line-heading {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    color: var(--ri-pine);
    font-size: 14px;
  }

  .replica-import .ri-ready [role="status"] { flex: 1 1 160px; min-width: 0; }
  .replica-import .ri-ready .ri-ready-name { display: block; overflow-wrap: anywhere; font-size: 12px; color: var(--ri-muted); }
  .replica-import .ri-ready .ri-actions { margin: 0; gap: 8px; flex: 1 1 auto; justify-content: flex-end; }
  .replica-import .ri-ready ~ .ri-segments { margin-top: 0; }
  .replica-import .ri-form-col { container-type: inline-size; }
  @container (max-width: 400px) {
    .replica-import .ri-form-footer > button { width: 100%; }
  }

  .replica-import .ri-form-footer { padding-top: 16px; border-top: 1px solid rgba(16, 63, 54, 0.08); }
  .replica-import .ri-protocol-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
  .replica-import .ri-mode-note { flex-basis: 100%; margin: 0; }
  .replica-import .ri-protocol-controls > div { flex: 1 1 210px; }
  .replica-import .ri-progress { margin-top: 12px; min-width: 0; }
`
