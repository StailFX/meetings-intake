import { css } from '@emotion/react'

export const agendaResponsiveStyles = css`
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
