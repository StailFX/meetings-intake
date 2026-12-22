import { css } from '@emotion/react'
import { replicaTheme } from '../theme'

export const shellNavCss = css`
  .rs-brand-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .rs-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: #fff;
    text-decoration: none;
    font-size: 23px;
    font-weight: 740;
    letter-spacing: -0.045em;
    padding: 2px 10px;
    border-radius: 10px;
    transition: opacity 0.16s ease;
  }
  .rs-brand:hover { opacity: 0.96; }
  .rs-logo { box-shadow: 0 4px 12px -4px rgba(216, 246, 162, 0.45); }

  .rs-space {
    color: rgba(196, 217, 208, 0.72);
    padding: 24px 12px 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  .rs-nav-list {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .rs-nav-marker {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 0;
    border-radius: 11px;
    background: var(--rs-lime-nav);
    box-shadow: 0 4px 16px -4px rgba(216, 246, 162, 0.35);
    pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .rs-nav-marker[data-moving] {
      transition: transform 420ms cubic-bezier(0.22, 0.61, 0.26, 1),
        width 420ms cubic-bezier(0.22, 0.61, 0.26, 1);
    }
  }

  .rs-nav-item {
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-radius: 11px;
    color: #d6e6dc;
    text-decoration: none;
    font-weight: 600;
    font-size: 14px;
    min-height: 42px;
    transition:
      background-color ${replicaTheme.motion.fast} ease,
      color ${replicaTheme.motion.fast} ease,
      transform 80ms var(--rs-ease);
  }
  .rs-nav-item:hover { background: rgba(255, 255, 255, 0.08); color: #ffffff; }
  .rs-nav-item:active { transform: scale(0.985); }
  .rs-nav-item.rs-nav-on,
  .rs-nav-item.rs-nav-on:hover {
    background: transparent;
    color: #0f342c;
    transform: none;
    transition:
      background-color ${replicaTheme.motion.fast} ease,
      color 240ms ease 110ms,
      transform 80ms var(--rs-ease);
  }
  .rs-nav-item svg { width: 18px; height: 18px; flex-shrink: 0; opacity: 0.92; }
  .rs-nav-short { display: none; }

  .rs-side-plan {
    display: grid;
    gap: 5px;
    margin-top: 14px;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #e4f2e8;
    text-decoration: none;
    font-size: 12px;
    transition: background-color 160ms ease, border-color 160ms ease;
  }
  .rs-side-plan:hover { background: rgba(255, 255, 255, 0.12); border-color: rgba(216, 246, 162, 0.4); }
  .rs-side-plan-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-weight: 640; font-variant-numeric: tabular-nums; }
  .rs-side-plan-bar { height: 4px; border-radius: 999px; background: rgba(255, 255, 255, 0.16); overflow: hidden; }
  .rs-side-plan-bar > i { display: block; height: 100%; border-radius: 999px; background: var(--rs-lime); transition: width 220ms var(--rs-ease); }

  .rs-side-foot {
    margin-top: auto;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    padding: 14px 8px 0;
    color: #c1d5ca;
    font-size: 12px;
    display: grid;
    gap: 10px;
    transition: opacity 360ms cubic-bezier(0.22, 0.61, 0.26, 1), visibility 0s linear 0s;
  }
  .rs-side-foot[data-hidden="true"] {
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transition: opacity 220ms ease-out, visibility 0s linear 220ms;
  }
`
