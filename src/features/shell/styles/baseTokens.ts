import { css } from '@emotion/react'
import { tokens } from '@replica/ui'
import { replicaTheme } from '../../../theme'

export const shellBaseTokensCss = css`
  :root {
    --rs-ink: ${replicaTheme.ink};
    --rs-muted: ${replicaTheme.muted};
    --rs-paper: ${replicaTheme.paper};
    --rs-panel: ${replicaTheme.surface};
    --rs-line: ${replicaTheme.line};
    --rs-border: ${replicaTheme.border};
    --rs-border-strong: ${replicaTheme.borderStrong};
    --rs-shadow: ${replicaTheme.shadows.card};
    --rs-shadow-hover: ${replicaTheme.shadows.cardHover};
    --rs-pine: ${replicaTheme.pine};
    --rs-pine-hover: ${replicaTheme.pineHover};
    --rs-pine-dark: ${replicaTheme.pineDark};
    --rs-lime: ${replicaTheme.lime};
    --rs-lime-nav: ${replicaTheme.lime};
    --rs-amber: ${replicaTheme.amberDark};
    --rs-red: ${replicaTheme.red};
    --rs-ease: ${replicaTheme.motion.ease};
  }

  html, body {
    margin: 0;
    padding: 0;
    background: var(--rs-paper);
    color: var(--rs-ink);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    font-size: 15px;
    line-height: 1.5;
    overflow-x: clip;
    -webkit-font-smoothing: antialiased;
  }

  .rs-shell {
    --replica-sticky-height: 68px;
    --replica-page-title: ${tokens.font.pageTitle};
  }
  .rs-main :is(button, input, textarea, a, [tabindex]) {
    scroll-margin-block: calc(var(--replica-sticky-height) + 12px) 16px;
  }
  .rs-shell .rs-skip {
    position: fixed;
    z-index: 40;
    top: 8px;
    left: 12px;
    padding: 12px 16px;
    background: var(--rs-lime);
    color: var(--rs-pine-dark);
    border-radius: 10px;
    transform: translateY(-150%);
  }
  .rs-shell .rs-skip:focus { transform: none; }
  .rs-shell, .rs-shell * { box-sizing: border-box; }
  .rs-num { font-variant-numeric: tabular-nums; }
  .rs-sr-only {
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
`
