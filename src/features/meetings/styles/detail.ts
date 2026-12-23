import { css } from '@emotion/react'
import { viewEnterKeyframes } from '../../../theme'

export const meetingsDetailStyles = css`
  @media (prefers-reduced-motion: no-preference) {
    .ri-list {
      animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
    }
  }

  .ri-filter-bar { display: grid; gap: 10px; margin-bottom: 14px; }
  .ri-filter-pills { display: flex; flex-wrap: wrap; gap: 6px; }
  .ri-filter-pill {
    min-height: 30px;
    padding: 4px 10px;
    border-radius: 999px;
    border: 1px solid var(--ri-border);
    background: transparent;
    color: var(--ri-muted);
    font-size: 12.5px;
    font-weight: 560;
    cursor: pointer;
    transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease;
  }
  .ri-filter-pill:hover { background: #eef4ec; color: var(--ri-ink); }
  .ri-filter-pill[aria-pressed='true'] { background: var(--ri-pine); border-color: var(--ri-pine); color: #fff; }

  .ri-status-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
  }
  .ri-status-badge[data-status='transcribing'] { background: #e6f2fc; color: #16548a; }
  .ri-status-badge[data-status='ready'] { background: #eef4ec; color: #1d5746; }
  .ri-status-badge[data-status='draft'] { background: #fef3e1; color: #8c5310; }
  .ri-status-badge[data-status='published'] { background: #e6f4ea; color: #196444; }
  .ri-status-badge[data-status='archived'] { background: #edf1ef; color: #546962; }
  .ri-status-badge[data-status='failed'] { background: #fceae8; color: #9c2f27; }

  .ri-audio-drafts {
    display: grid;
    gap: 10px;
    margin-bottom: 14px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--ri-border);
  }
  .ri-audio-draft-row {
    display: grid;
    gap: 8px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid var(--ri-border);
    background: #f8fbf7;
  }
  .ri-audio-draft-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 13.5px;
  }

  .ri-member-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }
  .ri-member-chips-label { font-size: 12px; color: var(--ri-muted); margin-right: 2px; }
  .ri-member-chip {
    min-height: 28px;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid var(--ri-border);
    background: #fafcf9;
    color: var(--ri-ink);
    font-size: 12.5px;
    font-weight: 520;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
  }
  .ri-member-chip:hover { background: #eef4ec; border-color: #b7cfc3; }
  .ri-member-chip[aria-pressed='true'] { background: #e3f0e5; border-color: var(--ri-pine); color: var(--ri-pine); font-weight: 600; }

  .ri-head-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  .ri-inline-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .ri-empty-box { display: grid; gap: 10px; padding: 4px 0; }
  .ri-empty-box strong { font-size: 15px; color: var(--ri-ink); }
  .ri-proto-quick { position: relative; z-index: 2; font-size: 12.5px; font-weight: 600; color: var(--ri-pine); text-decoration: none; }
  .ri-proto-quick:hover { text-decoration: underline; }
`
