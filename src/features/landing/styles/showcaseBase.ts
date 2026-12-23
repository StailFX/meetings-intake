import { css, keyframes } from '@emotion/react'

const reveal = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
`

const dissolve = keyframes`
  to { opacity: 0; }
`

export const unfold = keyframes`
  from { grid-template-rows: 0fr; opacity: 0; }
  to { grid-template-rows: 1fr; opacity: 1; }
`

export const fold = keyframes`
  to { grid-template-rows: 0fr; opacity: 0; }
`

export const allocate = keyframes`
  from { stroke-dashoffset: 100; }
`

export const markTime = keyframes`
  from { transform: rotate(-90deg); }
`

export const showcaseBaseStyles = css`
  padding-block: var(--section-space);
  .feature-title { text-align: center; margin-bottom: clamp(42px, 5vw, 72px); }
  .feature-title .kicker { justify-content: center; }
  .feature-title p { margin: 20px auto 0; max-width: 62ch; text-wrap: balance; }
  [data-showcase] {
    display: grid; grid-template-columns: minmax(270px, 30%) minmax(0, 1fr);
    gap: clamp(26px, 5vw, 84px); align-items: center;
  }
  [role=tablist] { display: grid; position: relative; grid-auto-rows: 1fr; gap: 4px; }
  .tab-marker {
    position: absolute; grid-area: 1 / 1 / 2 / 2; inset: 0; border-radius: 16px; background: #e2efd9;
    pointer-events: none; transition: transform 620ms var(--settle);
  }
  .tab-option {
    --pad: 20px; --gap: 16px; border-radius: 16px; position: relative; padding: 18px var(--pad);
    transition: background 360ms var(--settle);
  }
  .tab-option:has([aria-selected=false]):hover { background: #eaf0e5; }
  .tab-option:has(:focus-visible) { outline: 2px solid var(--pine); outline-offset: 3px; }
  .tab-option .view-button:focus-visible { outline: none; }
  .tab-option button::after { content: ''; position: absolute; inset: 0; border-radius: 16px; }
  .view-button {
    display: grid; align-items: start; text-align: left; width: 100%;
    grid-template-columns: auto 1fr auto; gap: var(--gap, 14px); position: static;
    font-size: 19px; line-height: 24px; font-weight: 650; letter-spacing: -.025em;
  }
  .tab-option small {
    margin-inline: calc(22px + var(--gap)) 8px;
    display: block; font-size: 15px; color: var(--muted); font-weight: 400;
    line-height: 21px; margin-top: 6px; letter-spacing: normal;
  }
  .view-button svg { color: var(--pine); margin-top: 1px; }
  .view-button svg:last-child { transition: transform 520ms var(--settle), opacity 380ms; }
  .view-button[aria-selected=false] svg:last-child { opacity: 0; transform: translateX(-6px); }
  [role=tabpanel] {
    grid-area: 1 / 2;
    min-width: 0; border-radius: 28px; padding: clamp(22px, 4vw, 62px);
    background:
      radial-gradient(ellipse at 87% 2%, #e8f8c7, transparent 56%),
      linear-gradient(132deg, #c2dcc9, #8cb4a5);
  }
  [role=tabpanel][data-leaving] { z-index: 1; pointer-events: none; animation: ${dissolve} 310ms ease-in-out both; }
  [role=tabpanel]:not([data-leaving]) .sheet-body > :not(.meeting-label) {
    animation: ${reveal} 630ms var(--settle) 230ms backwards;
  }
  [role=tabpanel]:not([data-leaving]) .sheet-body > .sheet-heading ~ * { animation-delay: 300ms; }
`
