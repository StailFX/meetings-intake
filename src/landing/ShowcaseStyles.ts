import styled from '@emotion/styled'
import { keyframes } from '@emotion/react'
import { motion } from '@replica/ui'

const reveal = keyframes`
  from { opacity: .82; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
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
  [role=tablist] { display: grid; gap: 4px; }
  .tab-option {
    --pad: 20px; --gap: 16px; border-radius: 16px; position: relative; padding: 18px var(--pad);
    transition: background 160ms;
  }
  .tab-option:has([aria-selected=true]) { background: #e2efd9; }
  .tab-option:hover { background: #eaf0e5; }
  .tab-option:has(:focus-visible) { outline: 2px solid var(--pine); outline-offset: 3px; }
  .tab-option .view-button:focus-visible { outline: none; }
  .tab-option button::after { content: ''; position: absolute; inset: 0; border-radius: 16px; }
  .view-button {
    display: grid; align-items: start; text-align: left; width: 100%;
    grid-template-columns: auto 1fr auto; gap: var(--gap, 14px); position: static;
    font-size: 19px; line-height: 1.25; font-weight: 650; letter-spacing: -.025em;
  }
  .tab-option small {
    margin-inline: calc(22px + var(--gap)) 8px;
    display: block; font-size: 15px; color: var(--muted); font-weight: 400;
    line-height: 1.42; margin-top: 6px; letter-spacing: normal;
  }
  .view-button svg { color: var(--pine); margin-top: 1px; }
  .view-button[aria-selected=false] svg:last-child { visibility: hidden; }
  [role=tabpanel] {
    min-width: 0; border-radius: 28px; padding: clamp(22px, 4vw, 62px);
    background:
      radial-gradient(ellipse at 87% 2%, #e8f8c7, transparent 56%),
      linear-gradient(132deg, #c2dcc9, #8cb4a5);
  }
  .workspace {
    overflow: hidden; border-radius: 16px; background: #f5f7f1;
    animation: ${reveal} 240ms ${motion.easing};
    box-shadow: 0 1px 3px #0e34231a, 0 22px 48px -16px #0a2b2538;
    font-size: 15px; line-height: 1.38;
  }
  .sheet-bar, .sheet-heading, .owner, .lane, .task-meta, .task-top, .open-topic { display: flex; align-items: center; }
  .sheet-bar { background: var(--pine); color: white; padding: 15px 24px; gap: 10px; }
  .sheet-bar span { color: #d3e2dc; font-size: 14px; margin-left: auto; }
  .sheet-body { padding: clamp(20px, 2.3vw, 34px); min-height: 414px; }
  .meeting-label, .sheet-heading span, .workspace small { color: var(--muted); font-size: 14px; }
  .sheet-heading { gap: 8px; justify-content: space-between; flex-wrap: wrap; margin: 6px 0 24px; }
  .sheet-heading h3 { font-size: clamp(23px, 2.1vw, 31px); letter-spacing: -.04em; line-height: 1.2; }
  .stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
  .stats > div, .current-task, .ticket, .draft, .dialogue, .agenda-details > div {
    border: 1px solid #103f3618; background: white; border-radius: 13px;
    box-shadow: 0 3px 8px #103f3605;
  }
  .stats > div { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 8px; padding: 14px; }
  .stats svg { border-radius: 9px; background: var(--lime); color: var(--pine); padding: 6px; width: 30px; height: 30px; }
  .stats > div:nth-of-type(2) svg { background: #fcf1d9; color: #7e5114; }
  .stats > div:last-child svg { background: #e5eee7; }
  .stats strong { font-size: 27px; line-height: 1.2; }
  .stats span { grid-column: 1/-1; font-size: 14px; color: #435d54; }
  .current-task { padding: 6px 18px 16px; }
  .current-task strong { display: block; font-size: 18px; letter-spacing: -.02em; }
  .task-top { flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; }
  .task-top button { display: inline-flex; gap: 6px; align-items: center; min-height: 44px; color: var(--pine); font-weight: 600; font-size: 14px; }
  .task-top button:hover { text-decoration: underline; }
  .task-meta { color: var(--muted); font-size: 14px; gap: 16px; margin-top: 12px; flex-wrap: wrap; }
  .task-meta .owner { color: var(--ink); }
  .open-topic {
    margin-top: 12px; padding: 16px 18px; gap: 10px; background: #e4eee6; color: var(--pine); border-radius: 12px;
  }
  .open-topic span { margin-left: auto; font-size: 13px; white-space: nowrap; }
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
  .draft, .agenda-details { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .draft { padding: 23px; }
  .draft > div:first-of-type, .draft > div:last-child { grid-column: 1/-1; }
  .draft strong, .agenda-details strong { font-size: 19px; line-height: 1.3; letter-spacing: -.02em; }
  .draft small, .agenda-details small { display: block; margin-bottom: 8px; }
  .draft p { color: var(--pine); border-left: 3px solid #88a679; padding-left: 12px; }
  .dialogue { padding: 10px; }
  .dialogue > div { display: flex; gap: 15px; padding: 20px 14px; }
  .dialogue > div:nth-of-type(2) { border-radius: 9px; background: #edf6dc; }
  .dialogue strong { display: block; margin-bottom: 6px; color: #36593c; font-size: 14px; }
  .agenda-details > div { padding: 22px; }
  .agenda-details strong { display: block; margin-bottom: 26px; }
  .budget { height: 8px; background: linear-gradient(90deg, var(--pine) 25%, #e3ebe1 25%); border-radius: 4px; margin-bottom: 10px; }
  @media (max-width: 1100px) {
    .tab-option { padding-block: 15px; --pad: 15px; --gap: 10px; }
    .stats > div { padding: 10px; }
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
    .view-detail { color: var(--muted); font-size: 16px; margin-bottom: 18px; }
    .workspace { margin-bottom: 24px; box-shadow: 0 0 0 1px #103f3620, 0 10px 24px -14px #103f3633; }
    .sheet-body { min-height: 0; }
  }
  @media (max-width: 590px) {
    .sheet-bar { padding: 14px; }
    .sheet-body { padding: 14px; }
    .stats, .board-rows, .agenda-details { grid-template-columns: 1fr; gap: 6px; }
    .stats > div { display: flex; padding: 8px 12px; gap: 10px; }
    .stats svg { order: -1; width: 26px; height: 26px; padding: 4px; }
    .stats strong { order: 1; margin-left: auto; font-size: 18px; }
    .sheet-heading { margin-bottom: 16px; }
    .current-task { padding-inline: 12px; }
    .current-task strong { font-size: 16px; }
    .open-topic { flex-wrap: wrap; padding: 14px; gap: 6px; }
    .open-topic strong { flex: 1; }
    .open-topic span { width: 100%; padding-left: 24px; }
    .ticket strong { flex-basis: 100%; }
    .task-meta { gap: 8px 12px; }
    .draft { grid-template-columns: 1fr; padding: 14px; gap: 14px; }
    .agenda-details > div { padding: 18px; }
    .agenda-details strong { margin-bottom: 16px; }
  }
`
