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

export const showcaseLayoutStyles = css`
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
  .workspace {
    overflow: hidden; border-radius: 16px; background: #f5f7f1;
    box-shadow: 0 1px 3px #0e34231a, 0 22px 48px -16px #0a2b2538;
    font-size: 15px; line-height: 1.38;
  }
  .sheet-bar, .sheet-heading, .owner, .lane, .task-meta, .task-top { display: flex; align-items: center; }
  .sheet-bar { background: var(--pine); color: white; padding: 15px 24px; gap: 10px; }
  .sheet-bar span { color: #d3e2dc; font-size: 14px; margin-left: auto; }
  .sheet-body { padding: clamp(20px, 2.3vw, 34px); min-height: 512px; }
  .meeting-label, .sheet-heading span, .workspace small { color: var(--muted); font-size: 14px; }
  .sheet-heading { gap: 8px; justify-content: space-between; flex-wrap: wrap; margin: 6px 0 24px; }
  .sheet-heading h3 { font-size: clamp(23px, 2.1vw, 31px); letter-spacing: -.04em; line-height: 1.2; }
  .stats { margin-top: 12px; padding-inline: 16px; }
  .stats, .current-task, .ticket, .draft, .dialogue, .agenda-topic {
    border: 1px solid #103f3618; background: white; border-radius: 13px;
    box-shadow: 0 3px 8px #103f3605;
  }
  .stats > div { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding-block: 10px; }
  .stats > div + div { border-top: var(--rule); }
  .stats > div > svg { border-radius: 9px; background: var(--lime); color: var(--pine); padding: 6px; width: 30px; height: 30px; }
  .stats > div:nth-of-type(2) > svg { background: #fcf1d9; color: #7e5114; }
  .stats > div:last-child > svg { background: #e5eee7; }
  .stats b { font-size: 13px; font-weight: 600; color: var(--pine); background: #e6efe6; padding: 1px 6px; border-radius: 6px; }
  .stats span, .stats p { font-size: 14px; color: #435d54; }
  .stats p { margin-top: 2px; }
  .current-task { padding: 6px 18px 16px; }
  .current-task strong { display: block; font-size: 18px; letter-spacing: -.02em; }
  .task-top { flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; }
  .task-top button { display: inline-flex; gap: 6px; align-items: center; min-height: 44px; color: var(--pine); font-weight: 600; font-size: 14px; }
  .task-top button:hover { text-decoration: underline; }
  .task-meta { color: var(--muted); font-size: 14px; gap: 16px; margin-top: 12px; flex-wrap: wrap; }
  .task-meta .owner { color: var(--ink); }
  .owner { gap: 7px; font-size: 14px; }
  .owner b { background: #e6efe6; color: var(--pine); font-size: 13px; border-radius: 50%; width: 26px; height: 26px; display: grid; place-items: center; }
  .tag { display: inline-block; font-size: 13px; font-weight: 550; color: #2e593a; padding: 5px 10px; border-radius: 9px; background: #eef7d9; }
  .tag[data-phase=draft], .tag[data-phase=pending] { background: #fcf1d9; color: #7e5114; }
  .tag[data-phase=done] { background: var(--lime); }
`
