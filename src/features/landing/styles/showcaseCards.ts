import { css } from '@emotion/react'
import { allocate, markTime } from './showcaseBase'

export const showcaseCardsStyles = css`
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
`
