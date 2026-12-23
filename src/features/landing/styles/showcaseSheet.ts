import { css } from '@emotion/react'

export const showcaseSheetStyles = css`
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
