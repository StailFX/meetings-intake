import { css } from '@emotion/react'
import { replicaTheme, workspaceColors } from '../../../theme'

export const agendaBaseStyles = css`
  .replica-agenda {
    --ra-ink: ${replicaTheme.ink};
    --ra-muted: ${replicaTheme.muted};
    --ra-paper: ${replicaTheme.paper};
    --ra-line: ${replicaTheme.line};
    --ra-border: ${replicaTheme.border};
    --ra-border-strong: ${replicaTheme.borderStrong};
    --ra-shadow: ${replicaTheme.shadows.card};
    --ra-shadow-hover: ${replicaTheme.shadows.cardHover};
    --ra-pine: ${replicaTheme.pine};
    --ra-pine-hover: ${replicaTheme.pineHover};
    --ra-lime: ${replicaTheme.lime};
    --ra-ease: ${replicaTheme.motion.ease};
    display: grid;
    grid-template-columns: 224px minmax(0, 1fr);
    min-height: 100vh;
    margin: -8px;
    background: var(--ra-paper);
    color: var(--ra-ink);
    font: 15px/1.5 Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
  }

  .replica-agenda *, .replica-agenda *::before, .replica-agenda *::after { box-sizing: border-box; }
  .replica-agenda :is(button, input, textarea) { font: inherit; }
  .replica-agenda :is(button, a):focus-visible {
    outline: 3px solid rgba(16, 63, 54, 0.35);
    outline-offset: 2px;
  }
  .replica-agenda a { color: inherit; }
  .replica-agenda h1, .replica-agenda h2 { margin: 0; line-height: 1.12; }
  .replica-agenda h1 { font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px)); letter-spacing: -0.045em; font-weight: 700; }
  .replica-agenda h2 { font-size: 20px; line-height: 1.25; letter-spacing: -0.03em; }
  .replica-agenda p { margin: 8px 0; }
  .replica-agenda .ra-num { font-variant-numeric: tabular-nums; }
  .replica-agenda .ra-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .replica-agenda .ra-nav {
    background: linear-gradient(180deg, ${workspaceColors.ink.pineDeep} 0%, ${workspaceColors.ink.pineMid} 100%);
    color: white;
    padding: 28px 16px;
  }
  .replica-agenda .ra-brand {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 0 10px;
    color: white;
    font-size: 24px;
    font-weight: 730;
    letter-spacing: -0.05em;
    text-decoration: none;
  }
  .replica-agenda .ra-brand span {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    color: var(--ra-pine);
    background: var(--ra-lime);
    font-size: 16px;
  }
  .replica-agenda .ra-nav nav { margin-top: 36px; }
  .replica-agenda .ra-nav nav a {
    display: block;
    padding: 11px 14px;
    border-radius: 11px;
    background: var(--ra-lime);
    color: ${workspaceColors.ink.pineDark};
    font-size: 16px;
    font-weight: 660;
    text-decoration: none;
    box-shadow: 0 4px 16px -4px rgba(216, 246, 162, 0.35);
  }
  .replica-agenda .ra-workspace { min-width: 0; }
  .replica-agenda .ra-top {
    padding: 18px clamp(18px, 4vw, 58px);
    border-bottom: 1px solid rgba(16, 63, 54, 0.09);
    background: rgba(244, 246, 240, 0.88);
    color: var(--ra-muted);
    font-size: 13px;
  }
  .replica-agenda .ra-top span { margin: 0 5px; }
  .replica-agenda .ra-main { max-width: 1330px; margin: auto; padding: 26px clamp(16px, 4vw, 58px) 42px; }
`
