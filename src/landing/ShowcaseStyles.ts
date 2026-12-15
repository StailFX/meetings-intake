import styled from '@emotion/styled'
import { keyframes } from '@emotion/react'

const reveal = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
`

const dissolve = keyframes`
  to { opacity: 0; }
`

const unfold = keyframes`
  from { grid-template-rows: 0fr; opacity: 0; }
  to { grid-template-rows: 1fr; opacity: 1; }
`

const fold = keyframes`
  to { grid-template-rows: 0fr; opacity: 0; }
`

const allocate = keyframes`
  from { stroke-dashoffset: 100; }
`

const markTime = keyframes`
  from { transform: rotate(-90deg); }
`

export const Showcase = styled.section`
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
  .board-rows { margin-top: 12px; display: grid; gap: 10px; grid-template-columns: 1fr 1fr; }
  .board-rows > div { border-radius: 14px; padding: 12px; background: #e9eee5; }
  .board-rows > div:first-of-type { background: #f0eee3; }
  .ticket { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 14px; }
  .ticket strong { flex: 1 1 180px; }
  .ticket > span:last-child { font-size: 14px; color: var(--muted); margin-left: auto; }
  .lane { margin: 0 0 9px 3px; gap: 8px; font-size: 14px; font-weight: 600; }
  .lane i { width: 7px; height: 7px; border-radius: 50%; background: #297858; }
  .board-rows > div:first-of-type i { background: #b8791a; }
  .draft { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .draft { padding: 23px; }
  .draft > div:first-of-type, .draft > div:last-child { grid-column: 1/-1; }
  .draft strong, .agenda-details strong { font-size: 19px; line-height: 1.3; letter-spacing: -.02em; }
  .draft small, .agenda-details small { display: block; margin-bottom: 8px; }
  .draft p { color: var(--pine); border-left: 3px solid #88a679; padding-left: 12px; }
  .dialogue { padding: 10px; }
  .dialogue > div { display: flex; gap: 15px; padding: 20px 14px; }
  .dialogue > div:nth-of-type(2) { border-radius: 9px; background: #edf6dc; }
  .dialogue strong { display: block; margin-bottom: 6px; color: #36593c; font-size: 14px; }
  .workspace button.view-link {
    display: inline-flex; gap: 7px; align-items: center; min-height: 44px; margin-top: 6px;
    color: var(--pine); font-weight: 600; font-size: 14px;
  }
  .workspace .stats button.view-link { margin: 0; }
  .view-link:hover { text-decoration: underline; text-underline-offset: 4px; }
  .view-link svg { transition: transform 320ms var(--settle); }
  .stats .view-link:hover svg { transform: translateX(3px); }
  .time-budget {
    display: grid; grid-template-columns: minmax(88px, 27%) 1fr auto; align-items: center; gap: 18px;
    padding: 22px clamp(20px, 2vw, 32px); border-radius: 16px; color: white;
    background:
      radial-gradient(ellipse at 18% 0%, #2c6750, transparent 65%),
      linear-gradient(115deg, var(--pine), #092f29);
  }
  .time-dial { width: 100%; max-width: 154px; color: var(--lime); fill: none; }
  .time-used { transition: stroke-dashoffset 640ms var(--settle); animation: ${allocate} 900ms var(--settle) 310ms backwards; }
  .minute-marker { transform-origin: center; transition: transform 640ms var(--settle); animation: ${markTime} 900ms var(--settle) 310ms backwards; }
  .time-budget small { color: #d3e2dc; font-size: 15px; }
  .time-budget strong {
    display: block; margin-bottom: 10px; font-size: clamp(24px, 2.3vw, 34px);
    letter-spacing: -.04em; font-weight: 600; line-height: 1.15;
  }
  .time-budget span { color: var(--lime); }
  .adjust-time { display: flex; gap: 8px; }
  .adjust-time button {
    display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%;
    background: var(--lime); color: var(--pine); transition: background 280ms, transform 220ms;
  }
  .adjust-time button:first-of-type { background: #ffffff19; color: white; }
  .adjust-time button[aria-disabled=true] { cursor: default; opacity: .48; }
  .adjust-time button:focus-visible { outline-color: white; }
  .adjust-time button[aria-disabled=false]:active { transform: scale(.94); }
  @media (hover: hover) {
    .adjust-time button[aria-disabled=false]:hover { background: white; color: var(--pine); }
  }
  .agenda-topic { margin-top: 14px; padding: 18px 22px; }
  .agenda-topic small { margin-bottom: 5px; }
  @media (min-width: 900px) and (max-width: 1150px), (min-width: 591px) and (max-width: 689px) {
    .adjust-time { flex-direction: column-reverse; }
    .time-budget { gap: 12px; }
    .time-budget strong { font-size: 22px; }
  }
  @media (max-width: 1100px) {
    .tab-option { padding-block: 15px; --pad: 15px; --gap: 10px; }
    .stats > div { gap: 8px; }
    .board-rows { gap: 6px; }
  }
  @media (max-width: 899px) {
    .feature-title { text-align: left; margin-bottom: 28px; }
    .feature-title .kicker { justify-content: flex-start; }
    .feature-title p { margin-inline: 0; text-wrap: pretty; }
    [data-showcase] { display: block; }
    [data-showcase] > div { border-top: 1px solid #103f3626; }
    [data-showcase] > div:last-child { border-bottom: 1px solid #103f3626; }
    .view-button { align-items: center; padding: 20px 0; gap: 14px; border-radius: 0; scroll-margin-top: 10px; }
    .view-button[aria-expanded=true] svg:last-child { transform: rotate(180deg); }
    .view-button:hover { background: transparent; }
    [role=region]:not([hidden]) {
      display: grid; grid-template-rows: 1fr; animation: ${unfold} 680ms var(--settle);
    }
    [role=region][data-leaving] { animation: ${fold} 520ms cubic-bezier(.4, 0, .25, 1) both; }
    .screen { min-height: 0; overflow: clip; overflow-clip-margin: 4px; }
    .view-detail { color: var(--muted); font-size: 16px; margin-bottom: 18px; }
    .workspace { margin-bottom: 24px; box-shadow: 0 0 0 1px #103f3620, 0 10px 24px -14px #103f3633; }
    .sheet-body { min-height: 0; }
  }
  @media (max-width: 590px) {
    .sheet-bar { padding: 14px; }
    .sheet-body { padding: 14px; }
    .board-rows { grid-template-columns: 1fr; gap: 6px; }
    .stats { padding-inline: 12px; }
    .stats > div { grid-template-columns: auto 1fr; align-items: start; gap: 4px 10px; }
    .stats > div > svg { width: 26px; height: 26px; padding: 4px; }
    .stats span { grid-column: 2; font-size: 13px; }
    .sheet-heading { margin-bottom: 16px; }
    .current-task { padding-inline: 12px; }
    .current-task strong { font-size: 16px; }
    .ticket strong { flex-basis: 100%; }
    .task-meta { gap: 8px 12px; }
    .draft { grid-template-columns: 1fr; padding: 14px; gap: 14px; }
    .time-budget { grid-template-columns: 35% 1fr; padding: 16px 14px; gap: 10px 14px; }
    .time-dial { grid-row: 1 / 3; }
    .adjust-time { grid-column: 2; }
    .time-budget strong { font-size: clamp(18px, 5.3vw, 24px); margin-bottom: 6px; }
    .time-budget small { font-size: 13px; margin-bottom: 5px; }
    .time-budget span { font-size: 14px; }
    .agenda-topic { padding: 16px; }
    .agenda-topic strong { font-size: 17px; }
    .workspace .stats button.view-link { grid-column: 2; justify-self: start; }
  }
`
