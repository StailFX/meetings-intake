import styled from '@emotion/styled'
import { keyframes } from '@emotion/react'

const arrive = keyframes`
  from { opacity: .69; transform: translateY(6px) }
  to { opacity: 1; transform: translateY(0) }
`

const tick = keyframes`
  from { stroke-dashoffset: 22; }
  to { stroke-dashoffset: 0; }
`

export const Stage = styled.section`
  --pad: clamp(20px, 2.2vw, 36px);
  position: relative; min-width: 0; border-radius: 30px;
  &:focus-visible { outline: 2px solid var(--lime); outline-offset: 5px; }
  .panel {
    padding: 0 16px 10px; border-radius: inherit; border: 1px solid #e1fff336;
    background: linear-gradient(145deg, #245448fa, #123f36fc 58%, #113930fa);
    box-shadow: inset 0 1px 0 #f0fff412, 0 26px 74px #001c1740;
  }
  .recording { padding: 20px calc(var(--pad) - 12px) 25px; }
  .row, .audio, .meta, .controls, .person, .deadline { display: flex; align-items: center; }
  .row { justify-content: space-between; gap: 8px; }
  .meeting h2 { font-size: 16px; font-weight: 600; letter-spacing: -.015em; }
  .meeting time { color: #bfd5cb; margin-left: auto; font-size: 14px; white-space: nowrap; }
  .meeting button { width: 44px; height: 44px; color: #e5f4ed; margin-right: -12px; }
  .meeting button:hover { background: #ffffff19; }
  .audio { gap: 17px; min-height: 50px; margin: 18px 0 19px; }
  button.play {
    flex: none; display: grid; place-items: center;
    width: 48px; height: 48px; border-radius: 50%; color: var(--pine);
    background: var(--lime); transition: background 280ms;
  }
  button.play:hover { background: #eaffca; }
  .audio .wave { flex: 1; min-width: 0; height: 48px; }
  .base { stroke: #a7d8bd; }
  .elapsed { stroke: var(--lime); clip-path: inset(0 calc(100% - var(--played, 0%)) 0 0); }
  .duration { font-size: 14px; font-variant-numeric: tabular-nums; color: #d7ebe2; }
  .text-only { font-size: 15px; color: #c9ded6; }
  blockquote {
    max-width: 25ch; min-height: 2.56em; font-weight: 500; font-size: clamp(23px, 2vw, 32px);
    line-height: 1.28; letter-spacing: -.025em; text-wrap: balance; animation: ${arrive} 540ms var(--settle);
  }
  [data-part] { -webkit-box-decoration-break: clone; box-decoration-break: clone; transition: color 220ms, background 220ms, box-shadow 220ms; border-radius: 5px; }
  [data-part="date"] {
    color: var(--lime); text-decoration: underline; text-underline-offset: .18em;
    text-decoration-thickness: 2px; text-decoration-color: #d8f6a289;
  }
  .paper {
    background: #fcfdf9; color: var(--ink); padding: 14px 24px 23px;
    border-radius: 19px; box-shadow: 0 6px 20px #09292016;
  }
  .paper button:focus-visible { outline-color: var(--pine); }
  .status {
    display: inline-flex; gap: 7px; align-items: center; font-size: 13px;
    font-weight: 600; border-radius: 50px; color: #7e5114;
    padding: 5px 11px; background: #fcf1d9; animation: ${arrive} 540ms var(--settle);
  }
  .status:not(:has(svg))::before {
    content: ''; width: 6px; height: 6px; background: #b8791a; border-radius: 50%;
  }
  [data-step="done"] .status, [data-step="todo"] .status, [data-step="in_progress"] .status {
    background: #e2f5d5; color: #1b583e;
  }
  [data-step="todo"] .status::before, [data-step="in_progress"] .status::before { background: #278460; }
  button.source-button, .done-links button {
    display: inline-flex; align-items: center; gap: 6px; color: var(--pine);
    font-size: 14px; font-weight: 600; min-height: 44px;
  }
  button.source-button:hover, .done-links button:hover { text-decoration: underline; text-underline-offset: 4px; }
  .paper h3 { font-size: clamp(20px, 1.6vw, 24px); line-height: 1.23; letter-spacing: -.03em; margin: 10px 0 8px; }
  .meta { gap: 24px; flex-wrap: wrap; row-gap: 4px; }
  .person, .deadline { gap: 9px; font-size: 15px; font-weight: 550; min-height: 44px; }
  .avatar {
    width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%;
    color: #1a5946; background: #dfefe6; font-size: 14px; font-weight: 650;
  }
  .date button[aria-haspopup] {
    flex-direction: row-reverse; gap: 8px; border: 0; background: #eff3ed;
    font-size: 14px; font-weight: 550; min-height: 44px; border-radius: 12px; color: var(--pine);
  }
  .date button[aria-haspopup] span { color: var(--pine); }
  &[data-highlight="date"] .date button[aria-haspopup] { background: #e3fac4; }
  .date button[aria-haspopup]:hover { background: #e3eedb; }
  .paper .hint { margin: 11px 0 18px; font-size: 14px; line-height: 1.4; color: #526961; }
  .controls { gap: 10px; }
  .paper button.primary-step, .paper button.previous {
    display: inline-flex; align-items: center; justify-content: center;
    border-radius: 28px; min-height: 48px; gap: 12px; padding: 8px 16px;
  }
  .paper button.primary-step { width: 100%; font-size: 15px; font-weight: 600; }
  .paper button.previous { order: -1; width: 48px; color: var(--pine); background: #edf2eb; }
  .done-links { margin: 8px 0 -12px; }
  .board { animation: ${arrive} 560ms var(--settle); margin-bottom: 4px; }
  .board-title { min-height: 44px; }
  .board-title strong { font-size: 15px; letter-spacing: -.015em; }
  .board-title > span { color: #526961; font-size: 14px; font-variant-numeric: tabular-nums; }
  .board-title button {
    display: inline-flex; align-items: center; gap: 6px; min-height: 44px;
    font-size: 14px; font-weight: 600; color: var(--pine);
  }
  .board-title button:hover { text-decoration: underline; text-underline-offset: 3px; }
  .board ol {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr));
    list-style: none; padding: 0; margin: 0;
  }
  .board li {
    position: relative; text-align: center; color: #526961; padding: 22px 0 6px;
    font-size: 13px; line-height: 1.25; transition: color 240ms;
  }
  .board li::before, .board li::after {
    content: ''; position: absolute; left: 50%; top: 9px;
  }
  .board li:not(:last-child)::before {
    width: 100%; height: 2px; background: linear-gradient(to right, #347655 50%, #dce5dc 50%) 100% 0 / 200% 100%;
    transition: background-position 570ms var(--settle);
  }
  .board li[data-past=true]::before { background-position: 0 0; }
  .board li::after {
    transform: translate(-50%, -40%); background: #dce5dc; width: 9px; height: 9px; border-radius: 50%;
    transition: background 320ms, box-shadow 400ms;
  }
  .board li[data-past=true]::after, .board li[aria-current]::after { background: #347655; }
  .board li[aria-current]::after { box-shadow: 0 0 0 5px #deefcf; }
  .board li[aria-current] { color: var(--pine); font-weight: 700; }
  [data-step=done] .status path { stroke-dasharray: 22; animation: ${tick} 560ms var(--settle); }
  .paper[data-step=done] { background: linear-gradient(155deg, #f1fbe8, #fcfdf9 68%); }
  .source { padding-block: 22px; animation: ${arrive} 540ms var(--settle); }
  .paper[data-step] { animation: ${arrive} 540ms var(--settle); }
  .source h3 { margin-top: 0; }
  .transcript { font-size: 15px; color: #526961; line-height: 1.42; }
  .transcript .original { margin: 8px 0; background: #eff8db; color: var(--pine); padding: 8px 12px; border-left: 3px solid #568346; }
  .source small { color: #526961; display: block; margin-top: 8px; }
  .source .difference { margin-top: 12px; font-size: 15px; font-weight: 600; }
  .source .primary-step { margin-top: 16px; }
  .scenarios { display: flex; justify-content: center; gap: 5px; margin-top: 10px; }
  .scenarios button {
    flex: 1; padding: 0 6px; min-height: 44px; color: #d1e4dc;
    font-size: 14px; font-weight: 550; border-radius: 24px;
    transition: background 280ms;
  }
  .scenarios button:hover { background: #ffffff0d; }
  .scenarios button[aria-pressed=true] { color: var(--lime); background: #ffffff14; }
  .caption { position: absolute; text-shadow: 0 1px 5px #05251e; top: calc(100% + 17px); width: 100%; text-align: center; color: #c0d6ca; font-size: 13px; }
  [data-field] { border-radius: 8px; transition: background 280ms, box-shadow 280ms, transform 350ms var(--settle); }
  ${['name', 'date', 'action'].map(field => `
    &[data-highlight="${field}"] [data-part="${field}"] { background: var(--lime); color: var(--pine); box-shadow: 0 0 0 2px var(--lime); }
    &[data-highlight="${field}"] [data-field="${field}"] {
      background: #e3fac4; box-shadow: 0 0 0 4px #e3fac4; transform: translateY(-2px);
    }
  `).join('')}
  &:has(.date:focus-within) [data-part="date"], &:has(.date:hover) [data-part="date"] { text-decoration-thickness: 3px; text-decoration-color: var(--lime); }
  @media (max-width: 560px) {
    border-radius: 22px;
    .panel { padding: 0 10px 9px; }
    .recording { padding: 6px 9px 16px; }
    .meeting h2 { font-size: 14px; }
    .meeting time { font-size: 12px; }
    button.play { width: 44px; height: 44px; }
    .audio { gap: 12px; margin: 6px 0 10px; min-height: 44px; }
    .audio .wave { height: 40px; }
    blockquote { font-size: clamp(19px, 5.65vw, 25px); }
    .paper { padding: 8px 14px 16px; border-radius: 14px; }
    .paper h3 { font-size: 19px; margin-block: 6px 8px; }
    .meta { gap: 10px; }
    .person { gap: 6px; font-size: 14px; }
    .date button[aria-haspopup] { font-size: 13px; }
    .status { padding-inline: 8px; font-size: 12px; }
    button.source-button, .done-links button { font-size: 13px; }
    .paper button.primary-step { font-size: 14px; padding-inline: 10px; gap: 8px; white-space: normal; }
    .scenarios { gap: 1px; }
    .board li { font-size: 12px; }
    .board-title button { font-size: 13px; }
    .board-title strong { font-size: 14px; }
    .scenarios button { font-size: 13px; padding: 0 3px; }
    & .caption { position: static; margin-top: 14px; font-size: 12px; }
    .source { padding-block: 16px; }
  }
  @media (max-width: 374px) {
    .board-title strong span { display: none; }
    .meeting { flex-wrap: wrap; gap: 0; }
    .meeting time { order: 3; width: 100%; margin-top: -6px; }
    .scenarios { display: grid; grid-template-columns: repeat(2, 1fr); }
    .meta { gap: 3px 6px; }
    .date button[aria-haspopup] { padding-inline: 6px; }
  }
  @media (prefers-reduced-motion: reduce) {
    &[data-explained=true] [data-part]:not([data-part=plain]) { text-decoration: underline; text-underline-offset: .15em; }
    .elapsed { display: none; }
  }
`
