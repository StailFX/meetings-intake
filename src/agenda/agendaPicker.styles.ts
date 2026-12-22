import { css } from '@emotion/react'
import { replicaTheme, shimmerKeyframes } from '../theme'

export const agendaPickerStyles = css`
  .replica-agenda .ra-summary-actions { display: grid; gap: 8px; margin-top: 20px; }
  .replica-agenda .ra-budget { margin: 20px 0 16px; font-size: 16px; font-variant-numeric: tabular-nums; }
  .replica-agenda .ra-budget strong {
    font-size: 42px;
    line-height: 1;
    letter-spacing: -0.055em;
    color: var(--ra-pine);
  }
  .replica-agenda .ra-balance {
    margin: 12px 0 0;
    color: var(--ra-pine);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .replica-agenda .ra-over {
    padding: 7px 10px;
    border-radius: 10px;
    background: #fff0d6;
    color: ${replicaTheme.amberDark};
    font-size: 13px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda [role="alert"] { color: ${replicaTheme.red}; font-weight: 560; }
  .replica-agenda #ra-preview { margin-top: 12px; }
  .replica-agenda .ra-skeleton-stack { display: grid; gap: 12px; }
  .replica-agenda .ra-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }
  .replica-agenda .ra-skel-title { width: 52%; height: 28px; }
  .replica-agenda .ra-skel-row { width: 100%; height: 54px; border-radius: 12px; }
  .replica-agenda.ra-embedded { display: block; min-height: 0; margin: 0; background: transparent; }

  .replica-agenda .ra-eyebrow {
    line-height: 1.4;
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ra-muted);
  }

  @media (max-width: 1060px) {
    .replica-agenda:not(.ra-embedded) { grid-template-columns: 175px minmax(0, 1fr); }
  }

  @container (max-width: 600px) {
    .replica-agenda .ra-meta-fields { grid-template-columns: minmax(0, 1fr) 116px; }
    .replica-agenda .ra-meta-fields > :first-child { grid-column: 1 / -1; }
  }

  @media (max-width: 900px) {
    .replica-agenda { display: block; }
    .replica-agenda .ra-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; }
    .replica-agenda .ra-nav nav { margin-top: 0; }
    .replica-agenda .ra-top { padding: 10px 16px; }
    .replica-agenda .ra-hero { padding: 20px; }
    .replica-agenda .ra-grid { grid-template-columns: minmax(0, 1fr); }
    .replica-agenda .ra-summary { position: static; }
    .replica-agenda .ra-topic-actions button { min-height: 44px; }
  }

  @media (max-width: 760px) {
    .replica-agenda :is(input, textarea) { font-size: 16px; }
    .replica-agenda :is(.ra-button, .ra-alt) { min-height: 42px; }
  }

  @media (max-width: 520px) {
    .replica-agenda .ra-hero h2, .replica-agenda .ra-hero p { max-width: 100%; }
    .replica-agenda .ra-wave { display: none; }
  }

  @container (max-width: 400px) {
    .replica-agenda .ra-meta-fields,
    .replica-agenda .ra-topic-fields,
    .replica-agenda .ra-topic { grid-template-columns: minmax(0, 1fr); }
    .replica-agenda .ra-topic-actions { grid-column: 1; }
    .replica-agenda .ra-actions button { width: 100%; }
  }

  @media (max-width: 600px) {
    .replica-agenda .ra-heading { margin-bottom: 16px; }
    .replica-agenda .ra-heading .ra-button { width: 100%; }
    .replica-agenda :is(.ra-stack, .ra-grid, .ra-saved) { gap: 16px; }
    .replica-agenda .ra-hero { margin: 16px 0; }
    .replica-agenda .ra-box { padding: 16px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .replica-agenda .ra-wave i, .replica-agenda .ra-skeleton { animation: none !important; }
    .replica-agenda *, .replica-agenda *::before, .replica-agenda *::after { transition-duration: 0.01ms !important; }
  }
`
