import { css } from '@emotion/react'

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
    border-color: #cfd9d2;
    background: #ffffff;
  }

  .replica-agenda .ra-alt:hover:not(:disabled) {
    background: #f1f6ec;
    border-color: #afc2b5;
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

  .replica-agenda .ra-saved {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    justify-items: start;
  }

  .replica-agenda .ra-saved > :is(.ra-list, .ra-skeleton-stack) { width: 100%; margin: 0; }
  .replica-agenda .ra-saved-head {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }

  .replica-agenda .ra-group-title {
    margin: 4px 0 -8px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ra-muted);
  }

  .replica-agenda .ra-filter-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .replica-agenda .ra-filter-pill {
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid var(--ra-border);
    background: #f5f8f3;
    color: var(--ra-muted);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
  }
  .replica-agenda .ra-filter-pill[aria-pressed='true'] { background: var(--ra-pine); border-color: var(--ra-pine); color: #ffffff; }

  .replica-agenda .ra-lead-chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
  .replica-agenda .ra-lead-chip {
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--ra-border);
    background: #ffffff;
    color: var(--ra-pine);
    font-size: 12px;
    font-weight: 560;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease;
  }
  .replica-agenda .ra-lead-chip[aria-pressed='true'] { background: #e4efe5; border-color: var(--ra-pine); font-weight: 660; }

  .replica-agenda .ra-archived-badge {
    display: inline-flex;
    align-items: center;
    margin-left: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 650;
    background: #edf1ef;
    color: #465b53;
    vertical-align: middle;
  }

  .replica-agenda .ra-summary-divider { width: 100%; height: 1px; background: var(--ra-border); margin: 4px 0; }
  .replica-agenda .ra-danger-btn { color: #a52922; border-color: rgba(185, 56, 44, 0.28); }
  .replica-agenda .ra-danger-btn:hover:not(:disabled) { background: #fdeceb; border-color: rgba(185, 56, 44, 0.45); }
`
