import { css, keyframes } from '@emotion/react'

export const arrive = keyframes`
  from { opacity: .69; transform: translateY(6px) }
  to { opacity: 1; transform: translateY(0) }
`

export const tick = keyframes`
  from { stroke-dashoffset: 22; }
  to { stroke-dashoffset: 0; }
`

export const demoLayoutStyles = css`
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
`
