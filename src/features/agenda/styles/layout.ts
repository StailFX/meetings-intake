import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

export const agendaLayoutStyles = css`
  .replica-agenda .ra-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 24px;
  }

  .replica-agenda .ra-back {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 640;
    color: var(--ra-pine);
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }

  .replica-agenda .ra-back:hover {
    color: var(--ra-pine-hover);
    text-decoration-color: var(--ra-pine-hover);
  }

  .replica-agenda .ra-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(265px, 0.44fr);
    gap: 20px;
    align-items: start;
  }

  .replica-agenda .ra-stack {
    container-type: inline-size;
    display: grid;
    gap: 20px;
    min-width: 0;
  }

  .replica-agenda .ra-box {
    min-width: 0;
    margin: 0;
    padding: 24px;
    border: 1px solid var(--ra-border);
    border-radius: 16px;
    background: ${workspaceColors.surface.white};
    box-shadow: var(--ra-shadow);
  }

  .replica-agenda .ra-summary { position: sticky; top: 88px; }

  .replica-agenda legend {
    float: left;
    width: 100%;
    margin: 0 0 16px;
    padding: 0;
    font-size: 20px;
    line-height: 1.25;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--ra-ink);
  }

  .replica-agenda legend + * { clear: both; }
  .replica-agenda .ra-topics:empty { display: none; }
  .replica-agenda .ra-box > p + .ra-topics:empty + .ra-actions { margin-top: 16px; }

  .replica-agenda .ra-meta-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(208px, 0.65fr) 116px;
    gap: 16px;
  }

  .replica-agenda textarea { resize: none; line-height: 1.55; }
`
