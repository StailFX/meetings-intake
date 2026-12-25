import { css } from '@emotion/react'
import { replicaTheme, workspaceColors } from '../../../theme'

export const agendaTopicsStyles = css`
  .replica-agenda .ra-topic {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: start;
    gap: 10px 12px;
    padding: 14px;
    border: 1px solid var(--ra-border);
    border-radius: 14px;
    background: ${workspaceColors.surface.paper};
    transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
  }

  .replica-agenda .ra-topic:focus-within { border-color: ${workspaceColors.border.focus}; background: ${workspaceColors.surface.tintAlt}; }
  .replica-agenda .ra-topic:hover {
    border-color: var(--ra-border-strong);
    background: ${workspaceColors.surface.white};
    box-shadow: 0 4px 14px -10px rgba(16, 63, 54, 0.22);
  }

  .replica-agenda .ra-number {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 30px;
    border-radius: 9px;
    background: ${workspaceColors.surface.focus};
    color: var(--ra-pine);
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda .ra-topic-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 92px;
    gap: 14px 12px;
  }

  .replica-agenda .ra-topic-fields > :first-child,
  .replica-agenda .ra-source { grid-column: 1 / -1; }
  .replica-agenda .ra-topic-fields > :first-child input { font-weight: 640; }

  .replica-agenda .ra-source a {
    color: var(--ra-pine);
    font-weight: 620;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .replica-agenda .ra-reason { margin-top: -4px; }
  .replica-agenda .ra-suggest-note {
    margin: 12px 0 0;
    font-size: 13.5px;
    color: var(--ra-muted);
    overflow-wrap: anywhere;
  }
  .replica-agenda .ra-suggest-note[role="alert"] { color: ${replicaTheme.red}; font-weight: 560; }

  .replica-agenda .ra-topic-actions {
    grid-column: 2;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .replica-agenda .ra-topic-actions .ra-delete { margin-inline-start: auto; }
  .replica-agenda .ra-topic-actions button { min-height: 34px; padding: 5px 10px; font-size: 12.5px; }
  .replica-agenda .ra-delete { color: ${replicaTheme.red}; }
  .replica-agenda .ra-delete:hover:not(:disabled) { background: ${workspaceColors.status.danger.softBg}; border-color: ${workspaceColors.status.danger.borderTopic}; }

  .replica-agenda .ra-picker {
    margin-top: 14px;
    padding: 14px;
    border: 1px solid var(--ra-border);
    border-radius: 14px;
    background: ${workspaceColors.surface.fieldHover};
    display: grid;
    gap: 12px;
  }

  .replica-agenda .ra-picker .ra-list { margin-bottom: 0; }
`
