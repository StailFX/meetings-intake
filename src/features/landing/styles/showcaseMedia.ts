import { css } from '@emotion/react'
import { fold, unfold } from './showcaseBase'

export const showcaseMediaStyles = css`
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
