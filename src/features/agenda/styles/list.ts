import { css } from '@emotion/react'
import { replicaTheme, workspaceColors } from '../../../theme'

export const agendaListStyles = css`
  .replica-agenda :is(.ra-list, .ra-hero, .ra-source) { overflow-wrap: anywhere; }

  .replica-agenda .ra-list,
  .replica-agenda .ra-topics {
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 12px;
  }

  .replica-agenda .ra-picker .ra-list li,
  .replica-agenda .ra-agenda-link {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px 16px;
    padding: 16px;
    border: 1px solid var(--ra-border);
    border-radius: 13px;
    background: ${replicaTheme.surfaceSoft};
    transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
  }

  .replica-agenda .ra-picker .ra-list li:hover,
  .replica-agenda .ra-agenda-link:is(:hover, :focus-visible) {
    border-color: var(--ra-border-strong);
    background: ${workspaceColors.surface.white};
    box-shadow: var(--ra-shadow-hover);
  }

  .replica-agenda .ra-picker .ra-list span,
  .replica-agenda .ra-source {
    display: block;
    color: var(--ra-muted);
    font-size: 12.5px;
  }

  .replica-agenda .ra-heading > div { flex: 1 1 420px; }
  .replica-agenda .ra-heading .ra-intro {
    margin: 8px 0 0;
    color: var(--ra-muted);
    font-size: 14px;
    text-wrap: pretty;
  }
  .replica-agenda .ra-agenda-link {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    gap: 16px;
    text-decoration: none;
    color: var(--ra-pine);
  }
  .replica-agenda .ra-agenda-link strong { font-size: 16px; font-weight: 660; }
  .replica-agenda .ra-date {
    width: 52px;
    display: grid;
    text-align: center;
    border-radius: 12px;
    padding: 6px 0;
    color: var(--ra-pine);
    background: ${workspaceColors.surface.active};
    font-size: 12px;
    line-height: 1.25;
    font-weight: 600;
  }
  .replica-agenda .ra-date b { font-size: 19px; line-height: 1.1; }
  .replica-agenda .ra-duration {
    color: var(--ra-muted);
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 550;
  }
  .replica-agenda .ra-chevron { transition: transform 180ms var(--ra-ease); }
  @media (prefers-reduced-motion: no-preference) {
    .replica-agenda .ra-agenda-link:hover .ra-chevron { transform: translateX(3px); }
  }
  @media (max-width: 600px) {
    .replica-agenda .ra-heading > div { flex-basis: 100%; }
    .replica-agenda .ra-agenda-link {
      grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 4px 10px;
      padding: 12px;
    }
    .replica-agenda .ra-agenda-link strong { font-size: 15px; }
    .replica-agenda .ra-date { grid-row: 1 / 3; width: 44px; }
    .replica-agenda .ra-duration { grid-column: 2; }
    .replica-agenda .ra-chevron { grid-area: 1 / 3 / 3; }
  }
`
