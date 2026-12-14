import { ReplicaGlobalStyles, Select } from '@replica/ui'
import { flushSync } from 'react-dom'
import { Global, css } from '@emotion/react'
import styled from '@emotion/styled'
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Provider, ReactReduxContext } from 'react-redux'
import MeetingImportScreen, { type MeetingDraft } from './MeetingImportScreen'
import { ConfirmationContext, useConfirmAction } from './ConfirmAction'
import { AudioGuard } from './AudioImport'
import AgendaScreen from './AgendaScreen'
import { Access, Team, UserMenu, useSession } from './Team'
import { Landing } from './Landing'
import { apiJson, expireTeamSession, createApiServices } from './apiClient'
import { RemoteSlot } from './RemoteSlot'
import { SourcesScreen } from './SourcesScreen'
import { ShellErrorBoundary } from './ShellErrorBoundary'
import { createSandboxServices } from './sandboxServices'
import {
  sandbox,
  brojsHost,
  configuredModuleUrls,
  SERVER_WORKSPACE,
  readRoute,
  routeHref,
  getEffectiveApiBaseUrl,
  getEffectiveFeatureFlags,
  useHashRouting,
} from './releaseRuntime'
import {
  DEFAULT_ROLES,
  ROLE_KEY,
  createWorkspaceStore,
  selectActor,
  selectFlags,
  selectRoles,
  selectToast,
  setActor,
  setRoles,
  setToast,
  useWorkspaceDispatch,
  useWorkspaceSelector,
} from './store'
import {
  replicaTheme,
  resolveTheme,
  shimmerKeyframes,
  toastInKeyframes,
  viewEnterKeyframes,
  waveBreatheKeyframes,
} from './theme'

const shellGlobalStyles = css`
  :root {
    --rs-ink: ${replicaTheme.ink};
    --rs-muted: ${replicaTheme.muted};
    --rs-paper: ${replicaTheme.paper};
    --rs-panel: ${replicaTheme.surface};
    --rs-line: ${replicaTheme.line};
    --rs-border: ${replicaTheme.border};
    --rs-border-strong: ${replicaTheme.borderStrong};
    --rs-shadow: ${replicaTheme.shadows.card};
    --rs-shadow-hover: ${replicaTheme.shadows.cardHover};
    --rs-pine: ${replicaTheme.pine};
    --rs-pine-hover: ${replicaTheme.pineHover};
    --rs-pine-dark: ${replicaTheme.pineDark};
    --rs-lime: ${replicaTheme.lime};
    --rs-lime-nav: ${replicaTheme.lime};
    --rs-amber: ${replicaTheme.amberDark};
    --rs-red: ${replicaTheme.red};
    --rs-ease: ${replicaTheme.motion.ease};
  }

  html, body {
    margin: 0;
    padding: 0;
    background: var(--rs-paper);
    color: var(--rs-ink);
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    font-size: 15px;
    line-height: 1.5;
    overflow-x: clip;
    -webkit-font-smoothing: antialiased;
  }

  .rs-shell, .rs-shell * {
    box-sizing: border-box;
  }

  .rs-num {
    font-variant-numeric: tabular-nums;
  }

  .rs-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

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

  .rs-brand:hover {
    opacity: 0.96;
  }

  .rs-logo {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: var(--rs-lime);
    color: var(--rs-pine);
    flex-shrink: 0;
    box-shadow: 0 4px 12px -4px rgba(216, 246, 162, 0.45);
  }

  .rs-logo i {
    display: block;
    width: 3px;
    border-radius: 4px;
    background: currentColor;
    transform-origin: center;
    transition: transform 0.28s var(--rs-ease);
  }
  .rs-logo i:nth-child(odd) { height: 10px; }
  .rs-logo i:nth-child(even) { height: 18px; }

  .rs-brand:hover .rs-logo i:nth-child(1) { transform: scaleY(1.45); transition-delay: 0ms; }
  .rs-brand:hover .rs-logo i:nth-child(2) { transform: scaleY(0.72); transition-delay: 35ms; }
  .rs-brand:hover .rs-logo i:nth-child(3) { transform: scaleY(1.5); transition-delay: 70ms; }
  .rs-brand:hover .rs-logo i:nth-child(4) { transform: scaleY(0.78); transition-delay: 105ms; }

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
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .rs-nav-marker {
    position: absolute;
    top: 0;
    left: 0;
    border-radius: 11px;
    background: var(--rs-lime-nav);
    box-shadow: 0 4px 16px -4px rgba(216, 246, 162, 0.35);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: no-preference) {
    .rs-nav-marker[data-moving] {
      transition: transform ${replicaTheme.motion.enter} ${replicaTheme.motion.switchEase},
        width ${replicaTheme.motion.enter} ${replicaTheme.motion.switchEase};
    }

    /* Only the content changes. Keep navigation live and never stretch tall pages. */
    html[data-replica-switch] { view-transition-name: none; }
    html[data-replica-switch] .rs-stage { view-transition-name: replica-section; }
    html[data-replica-switch]::view-transition { pointer-events: none; }
    ::view-transition-group(replica-section) { animation: none; }
    ::view-transition-new(replica-section) { animation: none; }
    ::view-transition-old(replica-section) {
      animation-duration: ${replicaTheme.motion.enter};
      animation-timing-function: ${replicaTheme.motion.switchEase};
      object-fit: none;
      object-position: left top;
    }
  }

  .rs-nav-item {
    position: relative;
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
      background 0.18s ease,
      color 0.18s ease,
      transform 0.18s var(--rs-ease),
      box-shadow 0.18s ease;
  }

  .rs-nav-item:hover {
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;

  }

  .rs-nav-item:active {
    transform: scale(0.985);
  }

  .rs-nav-item.rs-nav-on,
  .rs-nav-item.rs-nav-on:hover {
    background: transparent;
    color: #0f342c;
    transform: none;
  }

  .rs-nav-item svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    opacity: 0.92;
  }

  .rs-side-foot {
    margin-top: auto;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    padding: 14px 8px 0;
    color: #c1d5ca;
    font-size: 12px;
    display: grid;
    gap: 10px;
  }

  .rs-crumb {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.78);
    border: 1px solid rgba(16, 63, 54, 0.09);
    font-size: 13px;
    color: var(--rs-muted);
  }

  .rs-crumb-sep {
    opacity: 0.45;
  }

  .rs-crumb strong {
    color: var(--rs-ink);
    font-weight: 640;
  }

  .rs-top-controls {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .rs-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 999px;
    background: var(--rs-pine);
    color: var(--rs-lime);
    font-size: 13px;
    font-weight: 700;
    letter-spacing: -0.02em;
    flex-shrink: 0;
    box-shadow: 0 2px 8px -2px rgba(16, 63, 54, 0.35);
  }

  .rs-role {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--rs-muted);
  }

  .rs-shell button[role="combobox"] {
    appearance: none;
  }

  .rs-role > div {
    width: 180px;
  }

  .rs-mobile-role {
    display: none;
  }

  .rs-shell :is(a, button, select, input, textarea):focus-visible {
    outline: 3px solid rgba(16, 63, 54, 0.35);
    outline-offset: 2px;
  }

  .rs-side :is(a, button):focus-visible {
    outline-color: var(--rs-lime);
    outline-offset: -3px;
  }

  .rs-card {
    background: var(--rs-panel);
    border: 1px solid var(--rs-border);
    border-radius: 16px;
    padding: 24px;
    min-width: 0;
    box-shadow: var(--rs-shadow);
    transition: border-color 0.18s ease, box-shadow 0.2s ease, transform 0.2s var(--rs-ease);
  }

  .rs-sandbox-protocol h1,
  .rs-disabled-section h1 {
    margin: 0 0 8px;
    font-size: clamp(24px, 3vw, 32px);
    letter-spacing: -0.04em;
  }

  .rs-error {
    border-color: #d6968a;
    background: #fff8f6;
  }

  .rs-error h2 {
    color: var(--rs-red);
    margin-bottom: 8px;
  }

  .rs-pagehead {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 24px;
  }

  .rs-eyebrow {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    line-height: 1.4;
    text-transform: uppercase;
    color: var(--rs-muted);
  }
  .rs-eyebrow-light { color: #c7e9b4; }
  .rs-muted { color: var(--rs-muted); font-size: 13.5px; }

  .rs-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 9px 16px;
    border-radius: 10px;
    border: 1.5px solid var(--rs-pine);
    background: var(--rs-pine);
    color: #fff;
    font: inherit;
    font-size: 13.5px;
    font-weight: 630;
    text-decoration: none;
    cursor: pointer;
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      transform 0.16s var(--rs-ease),
      box-shadow 0.16s ease;
  }

  .rs-btn:hover:not(:disabled) {
    background: var(--rs-pine-hover);
    border-color: var(--rs-pine-hover);
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  .rs-btn:active:not(:disabled) {
    transform: scale(0.985);
  }

  .rs-btn:disabled {
    opacity: 0.55;
    cursor: wait;
  }

  .rs-btn-alt {
    background: #ffffff;
    color: var(--rs-pine);
    border-color: #cfd9d2;
  }

  .rs-btn-alt:hover:not(:disabled) {
    background: #f1f6ec;
    border-color: #afc2b5;
    box-shadow: 0 4px 12px -6px rgba(16, 63, 54, 0.18);
  }

  .rs-link-btn {
    border: 0;
    padding: 0;
    background: transparent;
    color: var(--rs-pine);
    font: inherit;
    font-size: 14px;
    font-weight: 640;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    cursor: pointer;
    text-align: left;
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }

  .rs-link-btn:hover {
    color: var(--rs-pine-hover);
    text-decoration-color: var(--rs-pine-hover);
  }

  .rs-row-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 16px;
  }

  .rs-back-row {
    margin-bottom: 16px;
  }

  .rs-hero-meta {
    color: #d9edd9;
    font-size: 13.5px;
    margin-top: 10px;
  }

  .rs-hero-wave {
    position: absolute;
    inset: 16% 26px 16% auto;
    z-index: -1;
    width: 120px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    opacity: 0.72;
  }

  .rs-hero-wave i {
    display: block;
    width: 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, #d8f6a2 0%, rgba(185, 223, 135, 0.45) 100%);
    transform-origin: center;
    animation: ${waveBreatheKeyframes} 4.2s ease-in-out infinite;
  }

  .rs-hero-wave i:nth-child(2n) { animation-delay: 0.45s; }
  .rs-hero-wave i:nth-child(3n) { animation-delay: 0.9s; }
  .rs-hero-wave i:nth-child(5n) { animation-delay: 1.35s; }

  .rs-meeting-grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
    gap: 16px;
  }

  .rs-meeting-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }

  .rs-pill {
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 11.5px;
    font-weight: 680;
    background: #e7f0e4;
    color: var(--rs-pine);
  }

  .rs-pill-lime {
    background: var(--rs-lime);
    color: #0f342c;
  }

  .rs-source-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.65fr) minmax(270px, 1fr);
    gap: 20px;
    align-items: start;
  }

  .rs-box-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
  }

  .rs-count {
    border-radius: 999px;
    padding: 4px 11px;
    background: #edf3ea;
    color: var(--rs-muted);
    font-size: 12px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .rs-segments {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }

  .rs-segment-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    margin-bottom: 6px;
  }

  .rs-stamp {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 6px;
    background: rgba(16, 63, 54, 0.07);
    color: var(--rs-muted);
    font-variant-numeric: tabular-nums;
  }

  .rs-time {
    font-size: 12px;
    color: var(--rs-muted);
    font-variant-numeric: tabular-nums;
  }

  .rs-seg-focus {
    margin-left: auto;
    font-size: 12px;
    font-weight: 560;
    color: var(--rs-muted);
  }

  .rs-segment-text {
    margin: 0;
    line-height: 1.6;
    overflow-wrap: anywhere;
  }

  .rs-mark {
    background: #d8f6a2;
    color: #0f342c;
    padding: 1px 5px;
    border-radius: 5px;
    box-shadow: inset 0 -1px 0 rgba(16, 63, 54, 0.2);
  }

  .rs-source-aside {
    display: grid;
    gap: 14px;
    min-width: 0;
  }

  .rs-linked-group {
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid rgba(16, 63, 54, 0.1);
  }

  .rs-linked-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 8px;
  }

  .rs-linked-list li {
    display: grid;
    gap: 3px;
    padding: 10px 12px;
    border-radius: 11px;
    background: #f8faf5;
    border: 1px solid rgba(16, 63, 54, 0.08);
    transition: border-color 0.16s ease, background-color 0.16s ease, transform 0.16s var(--rs-ease);
  }

  .rs-linked-list li:hover {
    border-color: rgba(16, 63, 54, 0.2);
    background: #f2f7ec;
    transform: translateY(-1px);
  }

  .rs-empty-box {
    max-width: 640px;
  }

  .rs-loading {
    display: grid;
    gap: 16px;
  }

  .rs-loading-label {
    margin: 0;
    font-size: 13px;
  }

  .rs-skel-head {
    display: grid;
    gap: 10px;
  }

  .rs-skel-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
  }

  .rs-skel-stack {
    display: grid;
    gap: 10px;
  }

  .rs-skel-card {
    display: grid;
    gap: 12px;
    min-height: 168px;
  }

  .rs-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }

  .rs-skel-eyebrow { width: 110px; height: 14px; border-radius: 999px; }
  .rs-skel-title { width: 58%; height: 28px; }
  .rs-skel-line { width: 100%; height: 16px; }
  .rs-skel-short { width: 64%; }
  .rs-skel-block { width: 100%; height: 110px; border-radius: 12px; }

  .rs-nav-short { display: none; }

  /*
   * Responsive rules for ShellLayout, Sidebar, SidebarInner, TopBar and
   * MainContent live inside those styled components: Emotion injects their
   * class rules after this <Global>, so same-specificity @media overrides
   * here would lose the cascade.
   */
  @media (max-width: 900px) {
    /* Keep a consistent viewport without reserving a second gutter for overlay scrollbars. */
    html:has(.rs-shell) {
      /* Two sticky navigation rows (118px) plus space for the focus outline. */
      scroll-padding-top: 130px;
      scrollbar-gutter: auto;
      overflow-y: scroll;
    }
    .rs-brand {
      font-size: 20px;
      min-height: 44px;
      padding: 0 2px;
    }
    .rs-logo {
      width: 30px;
      height: 30px;
    }
    .rs-space,
    .rs-side-foot {
      display: none;
    }
    .rs-mobile-role {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #d9e8dd;
    }
    .rs-mobile-role-picker [role="combobox"] { min-height: 44px; }
    .rs-mobile-role-picker > div {
      width: min(42vw, 180px);
      color: var(--rs-ink);
    }
    .rs-nav-list {
      flex-direction: row;
      min-width: 0;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      scroll-padding-inline: 16px;
      gap: 6px;
      padding-bottom: 2px;
    }
    .rs-nav-list::-webkit-scrollbar { display: none; }
    .rs-nav-item {
      white-space: nowrap;
      flex-shrink: 0;
      padding: 8px 13px;
      min-height: 44px;
      border-radius: 11px;
      font-size: 13px;
      gap: 7px;
    }
    .rs-nav-item:hover { transform: none; }
    .rs-nav-list {
      mask-image: linear-gradient(to right, transparent, black 12px, black calc(100% - 12px), transparent);
      margin-inline: -12px;
      padding-inline: 12px;
      max-width: none;
    }
    .rs-nav-item:active {
      transform: scale(0.97);
    }
    .rs-nav-marker {
      box-shadow: 0 4px 14px -4px rgba(216, 246, 162, 0.4);
    }
    .rs-nav-item svg {
      width: 16px;
      height: 16px;
    }
    .rs-source-layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 600px) {
    .rs-nav-full { display: none; }
    .rs-nav-short { display: inline; }
    .rs-nav-item {
      padding: 8px 11px;
      gap: 6px;
    }
    .rs-pagehead { margin-bottom: 20px; }
    .rs-source-layout { gap: 16px; }
    .rs-card {
      padding: 16px;
    }
    .rs-mobile-role > span {
      display: none;
    }
  }

  @media (max-width: 900px), (max-height: 740px) {
    .rs-shell .rs-stage [role='dialog'][data-placement]:has([role='grid']) {
      --calendar-header: 68px;
      position: fixed;
      inset: calc(50dvh + var(--calendar-header) / 2) auto auto 50%;
      translate: -50% -50%;
      width: min(328px, calc(100vw - 24px));
      max-height: calc(100dvh - var(--calendar-header) - 24px);
      overflow-y: auto;
      overscroll-behavior: contain;
      box-shadow: 0 12px 36px rgba(13, 50, 43, 0.18), 0 0 0 100vmax rgba(13, 50, 43, 0.16);
    }
    @media (max-width: 900px) {
      .rs-shell .rs-stage [role='dialog'][data-placement]:has([role='grid']) {
        --calendar-header: 112px;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .rs-shell .rs-nav-marker { transition: none !important; }
    .rs-stage,
    .rs-toast,
    .rs-skeleton,
    .rs-hero-wave i {
      animation: none !important;
    }
    .rs-shell *,
    .rs-shell *::before,
    .rs-shell *::after {
      transition-duration: 0.01ms !important;
    }
  }
`

export const ShellLayout = styled.div`
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  min-height: 100vh;
  background: ${({ theme }) => resolveTheme(theme).paper};
  color: ${({ theme }) => resolveTheme(theme).ink};

  @media (max-width: 1180px) {
    grid-template-columns: 204px minmax(0, 1fr);
  }

  @media (max-width: 900px) {
    display: block;
    max-width: 100%;
  }
`

export const Sidebar = styled.aside`
  align-self: stretch;
  min-height: 100vh;
  background: linear-gradient(180deg, #0d322b 0%, #134138 100%);
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.07);
  color: #fff;

  @media (max-width: 900px) {
    position: sticky;
    top: 0;
    z-index: 30;
    min-height: 0;
    height: auto;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    padding: 10px 12px;
    background: linear-gradient(135deg, #0d322b 0%, #14433a 100%);
    box-shadow: 0 8px 20px -12px rgba(13, 50, 43, 0.45);
  }
`

const SidebarInner = styled.div`
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: 24px 14px 18px;
  gap: 6px;

  @media (max-width: 1180px) {
    padding: 20px 10px 14px;
  }

  @media (max-width: 900px) {
    position: static;
    height: auto;
    overflow: visible;
    padding: 0;
    gap: 8px;
  }
`

const RightWorkspace = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
`

export const TopBar = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  min-height: 62px;
  padding: 10px max(min(3.5vw, 48px), (100% - 1360px) / 2 + 48px);
  border-bottom: 1px solid rgba(16, 63, 54, 0.09);
  background: rgba(244, 246, 240, 0.86);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;

  @media (max-width: 900px) {
    display: none;
  }
`

const MainContent = styled.main`
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: clamp(20px, 3vw, 32px) clamp(14px, 3.5vw, 48px) 48px;
  min-width: 0;

  @media (max-width: 600px) {
    padding: 16px 12px 36px;
  }
`

export const StageContainer = styled.div`
  @media (prefers-reduced-motion: no-preference) {
    &:not(:has(.rs-remote-wrap)),
    .rs-remote-wrap > div:not([hidden], .rs-loading) {
      animation: ${viewEnterKeyframes} ${({ theme }) => resolveTheme(theme).motion.enter} ${({ theme }) => resolveTheme(theme).motion.switchEase};
    }
  }
`

const SandboxBanner = styled.aside`
  margin-bottom: 18px;
  background: linear-gradient(135deg, #ffffff 0%, #f5f9ef 100%);
  border: 1px solid rgba(16, 63, 54, 0.16);
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 22px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  p {
    margin: 6px 0 10px;
    color: ${({ theme }) => resolveTheme(theme).muted};
  }
  @media (max-width: 600px) {
    padding: 16px;
  }
`

export const DisabledSectionCard = styled.section`
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 24px;
  max-width: 680px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  h1 {
    margin: 0 0 8px;
    font-size: clamp(22px, 2.8vw, 30px);
    letter-spacing: -0.04em;
    color: ${({ theme }) => resolveTheme(theme).ink};
  }

  @media (max-width: 600px) {
    padding: 16px;
  }
`

export const ToastBanner = styled.div`
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 40;
  max-width: min(390px, calc(100vw - 36px));
  background: #0f342c;
  color: #f4f9f1;
  border: 1px solid rgba(216, 246, 162, 0.25);
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 13.5px;
  font-weight: 540;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.toast};
  animation: ${toastInKeyframes} 220ms ${({ theme }) => resolveTheme(theme).motion.ease} both;
`

const AudioLink = styled.a`
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #eaf5ee;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.md};
  padding: 9px 12px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  text-decoration: none;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ${({ theme }) => resolveTheme(theme).motion.ease};

  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.13);
    border-color: rgba(216, 246, 162, 0.45);
    transform: translateY(-1px);
  }

  &:active:not(:disabled) {
    transform: scale(0.985);
  }

  &:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`

const ActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 9px 16px;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.md};
  border: 1.5px solid ${({ theme }) => resolveTheme(theme).pine};
  background: ${({ theme }) => resolveTheme(theme).pine};
  color: #fff;
  font: inherit;
  font-size: 13.5px;
  font-weight: 630;
  cursor: pointer;
  transition:
    background 0.16s ease,
    border-color 0.16s ease,
    transform 0.16s ${({ theme }) => resolveTheme(theme).motion.ease},
    box-shadow 0.16s ease;

  &:hover:not(:disabled) {
    background: ${({ theme }) => resolveTheme(theme).pineHover};
    border-color: ${({ theme }) => resolveTheme(theme).pineHover};
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  &:active:not(:disabled) {
    transform: scale(0.985);
  }
`

type SectionKey = 'team' | 'meetings' | 'protocol' | 'board' | 'followup' | 'agenda' | 'sources'

type ParsedRoute =
  | { section: 'team'; route: string }
  | { section: 'meetings'; meetingId?: string; route: string }
  | { section: 'protocol'; route: string }
  | { section: 'board'; route: string }
  | { section: 'followup'; route: string }
  | { section: 'agenda'; id?: string; route: string }
  | { section: 'sources'; meetingId?: string; segmentId?: string; route: string }

const NAV_ITEMS: { key: SectionKey; label: string; shortLabel: string; href: string; icon: string }[] = [
  { key: 'team', label: 'Команда', shortLabel: 'Команда', href: '/team', icon: 'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M1 21a7 7 0 0 1 14 0 M16 6h6m-3-3v6' },
  { key: 'meetings', label: 'Встречи', shortLabel: 'Встречи', href: '/meetings', icon: 'M3 5h18v15H3z M7 3v4m10-4v4M3 10h18' },
  {
    key: 'protocol',
    label: 'Протокол',
    shortLabel: 'Протокол',
    href: '/protocols',
    icon: 'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7m-7 4h5',
  },
  {
    key: 'board',
    label: 'Доска поручений',
    shortLabel: 'Доска',
    href: '/board',
    icon: 'M3 5h18v14H3z M9 5v14m6-14v14',
  },
  {
    key: 'followup',
    label: 'Сводка',
    shortLabel: 'Сводка',
    href: '/followup',
    icon: 'M4 4v16h17 M8 16v-5m5 5V7m5 9v-8',
  },
  {
    key: 'agenda',
    label: 'Повестка',
    shortLabel: 'Повестка',
    href: '/agendas',
    icon: 'M4 5h16v15H4z M8 3v4m8-4v4M7 11h10m-10 4h7',
  },
  {
    key: 'sources',
    label: 'Реплики',
    shortLabel: 'Реплики',
    href: '/sources',
    icon: 'M3 12h2m2-4v8m4-13v19m4-17v14m4-11v8m2-4h1',
  },
]

const SECTION_TITLES = Object.fromEntries(NAV_ITEMS.map((item) => [item.key, item.label])) as Record<SectionKey, string>

const SUBTITLES: Record<SectionKey, string> = {
  team: 'Участники',
  meetings: 'Импорт встреч',
  protocol: 'Разбор встречи',
  board: 'Командная доска',
  followup: 'Сроки и вопросы',
  agenda: 'Повестка следующей встречи',
  sources: 'Исходные реплики',
}

function decodePart(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function parseRoute(pathname: string): ParsedRoute {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (clean === '/team') return { section: 'team', route: clean }
  const meeting = /^\/meetings(?:\/([^/]+))?$/.exec(clean)
  if (meeting) return { section: 'meetings', meetingId: meeting[1] && decodePart(meeting[1]), route: clean }
  if (clean === '/' || clean === '/protocols' || clean.startsWith('/protocols/')) {
    return { section: 'protocol', route: clean === '/' ? '/protocols' : clean }
  }
  if (clean === '/board' || clean.startsWith('/board/')) {
    return { section: 'board', route: clean }
  }
  if (clean === '/followup' || clean.startsWith('/followup/')) {
    return { section: 'followup', route: clean }
  }
  const agendaMatch = /^\/agendas(?:\/([^/]+))?$/.exec(clean)
  if (agendaMatch) {
    return { section: 'agenda', id: agendaMatch[1] ? decodePart(agendaMatch[1]) : undefined, route: clean }
  }
  const sourceSegMatch = /^\/sources\/([^/]+)\/segments\/([^/]+)$/.exec(clean)
  if (sourceSegMatch) {
    return {
      section: 'sources',
      meetingId: decodePart(sourceSegMatch[1]),
      segmentId: decodePart(sourceSegMatch[2]),
      route: clean,
    }
  }
  const sourceMeetingMatch = /^\/sources\/([^/]+)$/.exec(clean)
  if (sourceMeetingMatch) {
    return {
      section: 'sources',
      meetingId: decodePart(sourceMeetingMatch[1]),
      route: clean,
    }
  }
  if (clean === '/sources') {
    return { section: 'sources', route: clean }
  }
  return { section: 'protocol', route: '/protocols' }
}

function NavIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}

function shellRoute() {
  // readRoute defaults to /protocols even when Fire has no hash.
  if (brojsHost && !sandbox && !location.hash && /^\/(?:les|meetings-intake)\/?$/i.test(location.pathname)) return '/'
  return readRoute()
}

function sourceRouteWithReturn(nextPath: string) {
  const url = new URL(nextPath, window.location.origin)
  if (!url.pathname.startsWith('/sources/')) return url
  if (url.searchParams.has('returnTo')) return url

  const current = new URL(readRoute(), window.location.origin)
  const currentPath = current.pathname + current.search
  // Source links can be opened from any workspace surface. Keep that exact
  // route so the source view can offer a meaningful way back.
  if (/^\/(?:followup|board|protocols|meetings|agendas)(?:\/|$)/.test(current.pathname)) {
    url.searchParams.set('returnTo', currentPath)
  }
  return url
}

function ShellContent() {
  const dispatch = useWorkspaceDispatch()
  const legacyActor = useWorkspaceSelector(selectActor)
  const roles = useWorkspaceSelector(selectRoles)
  const actorOptions = roles.map((value) => ({ value, label: value }))
  const toast = useWorkspaceSelector(selectToast)
  const flags = useWorkspaceSelector(selectFlags)

  const [locationPath, setLocationPath] = useState(shellRoute)
  const apiBaseUrl = getEffectiveApiBaseUrl()
  const { session, account, setSession, retry } = useSession(flags.auth, apiBaseUrl)
  const actor = account?.user.name ?? legacyActor
  const writable = !account || account.role === 'owner' || account.role === 'lead'
  // Only keep the unsaved transcript while this identity owns the shell.
  const meetingDraft = useMemo<MeetingDraft>(() => ({}), [session, actor, apiBaseUrl])
  const guestEmail = useMemo(() => ({ current: '' }), [session])
  const actorRef = useRef(actor)
  actorRef.current = actor
  const toastTimerRef = useRef<number | undefined>(undefined)

  const hashMode = useHashRouting()
  const useCdnRemotes = brojsHost || sandbox
  const services = useMemo(
    () => (sandbox ? createSandboxServices() : createApiServices(() => actorRef.current, apiBaseUrl)),
    [apiBaseUrl],
  )

  const showToast = useCallback((text: string) => {
    dispatch(setToast(text))
    if (toastTimerRef.current !== undefined) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      dispatch(setToast(''))
      toastTimerRef.current = undefined
    }, 2800)
  }, [dispatch])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== undefined) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const audioActive = useRef(false)
  const { request, dialog, close } = useConfirmAction()
  useLayoutEffect(() => close, [session, locationPath, close])
  const needsConfirmation = useCallback((path: string) =>
    audioActive.current && !/^\/meetings\/*(?:\?|$)/.test(path), [])
  const confirmNavigation = useCallback((proceed: () => void) => {
    request({
      title: 'Перейти без сохранения?',
      description: 'Несохранённая аудиозапись и правки будут потеряны.',
      label: 'Перейти без сохранения',
      onConfirm: proceed,
    })
  }, [request])

  const navigate = useCallback((nextPath: string) => {
    const url = sourceRouteWithReturn(nextPath)
    const path = url.pathname + url.search
    const proceed = () => {
      if (path !== shellRoute() || (hashMode && !audioActive.current)) {
        window.history.pushState(null, '', routeHref(path))
      }
      setLocationPath(path)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    if (needsConfirmation(url.pathname)) confirmNavigation(proceed)
    else proceed()
  }, [hashMode, needsConfirmation, confirmNavigation])

  useLayoutEffect(() => {
    // A traversal can emit both popstate and hashchange. Decide once per destination.
    type Entry = { index: number; key: string }
    const { navigation } = window as Window & {
      navigation?: { currentEntry?: Entry; entries: () => Entry[] }
    }
    let originalIndex = navigation?.currentEntry?.index
    let handled = locationPath
    let approved: string | undefined
    const onPopState = () => {
      const next = shellRoute()
      const entry = navigation?.currentEntry
      const index = entry?.index
      if (next === locationPath) originalIndex = index
      if (next === handled) return
      handled = next
      if (next === locationPath) return
      if (next === approved || !needsConfirmation(next)) {
        setLocationPath(next)
        return
      }

      // Restore the current entry while the user decides. Replay only the accepted traversal.
      const delta = originalIndex !== undefined && index !== undefined ? index - originalIndex : 0
      if (delta) window.history.go(-delta)
      else {
        window.history.replaceState(window.history.state, '', routeHref(locationPath))
        handled = locationPath
      }
      confirmNavigation(() => {
        // A second hash edit can replace the forward entry while the dialog is open.
        if (delta && navigation && entry && navigation.currentEntry?.index === originalIndex &&
            navigation.entries()[entry.index]?.key === entry.key) {
          approved = next
          window.history.go(delta)
        } else {
          window.history.pushState(null, '', routeHref(next))
          setLocationPath(next)
        }
      })
    }
    window.addEventListener('popstate', onPopState)
    window.addEventListener('hashchange', onPopState)
    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('hashchange', onPopState)
    }
  }, [locationPath, needsConfirmation, confirmNavigation])

  const refreshRoles = useCallback(() => {
    void services
      .listMeetings()
      .then((meetings) => {
        const names = new Set<string>(DEFAULT_ROLES)
        for (const m of meetings) {
          for (const p of m.participants) {
            if (p.trim()) names.add(p.trim())
          }
        }
        dispatch(setRoles(Array.from(names)))
      })
      .catch(() => {})
  }, [dispatch, services])

  useEffect(() => {
    if (session !== 'legacy') return
    refreshRoles()
    const unsub = services.subscribe('run', refreshRoles)
    return () => unsub()
  }, [refreshRoles, services, session])

  function changeActor(next: string) {
    if (next === actor) return
    if (!audioActive.current) return applyActor(next)
    request({
      title: 'Сменить участника?',
      description: 'При смене участника несохранённая аудиозапись и правки будут потеряны.',
      label: 'Сменить участника',
      onConfirm: () => applyActor(next),
    })
  }

  function applyActor(next: string) {
    dispatch(setActor(next))
    try {
      sessionStorage.setItem(ROLE_KEY, next)
    } catch {
      /* ignore storage restrictions */
    }
  }

  const currentUrl = new URL(locationPath, location.origin)
  const home = currentUrl.pathname === '/'
  const accessRoute = currentUrl.pathname === '/login' || currentUrl.pathname === '/register'
  const requested = parseRoute(account && (home || accessRoute) ? '/meetings' : currentUrl.pathname)
  const parsed = requested.section === 'team' && account?.role !== 'owner'
    ? parseRoute('/meetings') : requested
  const invite = /^\/invite\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  const activeNavRef = useRef<HTMLAnchorElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.key === 'team') return account?.role === 'owner'
        if (item.key === 'agenda' && (!flags.agenda || !writable)) return false
        if (item.key === 'followup' && !flags.followup) return false
        return true
      }),
    [flags.agenda, flags.followup, writable, account?.role],
  )

  useEffect(() => {
    const current = NAV_ITEMS.find((item) => item.key === parsed.section)
    document.title = session === 'login' ? 'Реплика' : current ? `${current.label} · Реплика` : 'Реплика'
  }, [parsed.section, session])

  useLayoutEffect(() => {
    const item = activeNavRef.current
    const marker = markerRef.current
    const nav = item?.parentElement
    if (!item || !marker || !nav) {
      marker?.removeAttribute('style')
      return
    }

    // Offsets are relative to the strip even when it is mid-scroll.
    const measure = () => [item.offsetLeft, item.offsetTop, item.offsetWidth, item.offsetHeight, nav.clientWidth]
    let bounds = measure()
    const align = (move: boolean) => {
      const [left, top, width, height, viewport] = bounds
      marker.toggleAttribute('data-moving', move)
      marker.style.width = width + 'px'
      marker.style.height = height + 'px'
      marker.style.transform = `translate(${left}px, ${top}px)`
      if (nav.scrollWidth > viewport) {
        const smooth = move && window.matchMedia('(prefers-reduced-motion: no-preference)').matches
        nav.scrollTo({ left: left + (width - viewport) / 2, behavior: smooth ? 'smooth' : 'instant' })
      }
    }

    align(!!marker.style.transform)
    const observer = new ResizeObserver(() => {
      const next = measure()
      if (next.every((value, i) => value === bounds[i])) return
      bounds = next
      align(false)
    })
    observer.observe(nav)
    nav.querySelectorAll('a').forEach(link => observer.observe(link))
    return () => observer.disconnect()
  }, [parsed.section, session, visibleNavItems])

  const switching = useRef<ViewTransition | null>(null)
  useLayoutEffect(() => () => {
    switching.current?.skipTransition()
    switching.current = null
    document.documentElement.removeAttribute('data-replica-switch')
  }, [session])

  function onNavClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    switching.current?.skipTransition()
    switching.current = null
    const root = document.documentElement
    if (audioActive.current || !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        parseRoute(href.split('?')[0]).section === parsed.section) {
      root.removeAttribute('data-replica-switch')
      navigate(href)
      return
    }

    const from = window.location.href
    root.setAttribute('data-replica-switch', '')
    const transition = document.startViewTransition(() => {
      // A newer click, Back or a session change can precede the snapshot.
      if (switching.current === transition && window.location.href === from) {
        flushSync(() => navigate(href))
      }
    })
    switching.current = transition
    // A superseded snapshot rejects ready even though finished still resolves.
    void transition.ready.catch(() => undefined)
    const finish = () => {
      if (switching.current !== transition) return
      switching.current = null
      root.removeAttribute('data-replica-switch')
    }
    void transition.finished.then(finish, finish)
  }

  const brandHome = '/meetings'
  const audioPath = '/meetings?source=audio'
  const moduleUrls = {
    protocol: useCdnRemotes
      ? configuredModuleUrls.protocol
      : import.meta.env.VITE_PROTOCOL_MODULE_URL || '/modules/protocol/index.js',
    board: useCdnRemotes
      ? configuredModuleUrls.board
      : import.meta.env.VITE_BOARD_MODULE_URL || '/modules/board/index.js',
    followup: useCdnRemotes
      ? configuredModuleUrls.followup
      : import.meta.env.VITE_FOLLOWUP_MODULE_URL || '/modules/followup/index.js',
  }

  const forwardedFlags = useMemo(() => ({ ...flags, auth: Boolean(account) }), [flags, account])
  const onUnauthorized = useCallback(() => {
    expireTeamSession()
    setSession('login')
  }, [setSession])
  const hostAuth = account ? {
    auth: { user: account.user, team: { id: account.team.id }, role: account.role, permissions: account.permissions },
    onUnauthorized,
  } : {}

  function logout() {
    if (!audioActive.current) return void endSession()
    // Opening the modal closes the profile menu. Restore focus to its persistent trigger.
    const trigger = document.activeElement?.closest('.rs-mobile-role, .rs-top-controls')
      ?.querySelector<HTMLElement>('button[aria-expanded="true"]')
    trigger?.focus()
    request({
      title: 'Выйти из аккаунта?',
      description: 'Несохранённая аудиозапись и правки будут потеряны.',
      label: 'Выйти без сохранения',
      onConfirm: endSession,
    })
  }

  async function endSession() {
    try {
      await apiJson('/auth/logout', {})
      onUnauthorized()
    } catch {
      showToast('Не удалось выйти. Повторите попытку.')
    }
  }

  if (session !== 'legacy' && (!account || invite)) {
    const guestStyles = <Global styles={css`body { margin: 0; }`} />
    if (session === 'login' && home) {
      return <>{guestStyles}<Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} /></>
    }
    return <>{guestStyles}<Access
      key={invite ?? currentUrl.pathname}
      session={session}
      invite={invite}
      retry={retry}
      guestEmail={accessRoute ? guestEmail : undefined}
      initialRegister={currentUrl.pathname === '/register'}
      navigateGuest={accessRoute ? navigate : undefined}
      onSuccess={next => {
        if (invite || accessRoute) {
          window.history.replaceState(null, '', routeHref('/meetings'))
          setLocationPath('/meetings')
        }
        setSession(next)
      }}
    /></>
  }

  return (
    <ShellLayout className="rs-shell">
      <ReplicaGlobalStyles />
      {dialog}
      <Global styles={shellGlobalStyles} />
      <Sidebar className="rs-side" aria-label="Навигация Реплики">
        <SidebarInner className="rs-side-inner">
          <div className="rs-brand-row">
            <a
              className="rs-brand"
              href={routeHref(brandHome)}
              onClick={(e) => onNavClick(e, brandHome)}
            >
              <span className="rs-logo" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
              Реплика
            </a>
            {account ? <div className="rs-mobile-role"><UserMenu mobile account={account} logout={logout} /></div> :
            <div className="rs-mobile-role rs-mobile-role-picker">
              <span>Роль</span>
              <Select size="sm" aria-label="Участник (мобильный)" value={actor} options={actorOptions} onChange={changeActor} />
            </div>}
          </div>

          <div className="rs-space">Рабочее пространство</div>
          <nav className="rs-nav-list" aria-label="Разделы">
            <span className="rs-nav-marker" aria-hidden="true" ref={markerRef} />
            {visibleNavItems.map((item) => {
              const active = parsed.section === item.key
              return (
                <a
                  key={item.key}
                  ref={active ? activeNavRef : undefined}
                  href={routeHref(item.href)}
                  className={`rs-nav-item${active ? ' rs-nav-on' : ''}`}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={(e) => onNavClick(e, item.href)}
                >
                  <NavIcon path={item.icon} />
                  <span className="rs-nav-full">{item.label}</span>
                  <span className="rs-nav-short" aria-hidden="true">{item.shortLabel}</span>
                </a>
              )
            })}
          </nav>

          {!sandbox && writable && parsed.section !== 'meetings' && parsed.section !== 'protocol' && (
            <div className="rs-side-foot">
              <AudioLink href={routeHref(audioPath)} onClick={(event) => onNavClick(event, audioPath)}>
                Загрузить аудио
              </AudioLink>
            </div>
          )}
        </SidebarInner>
      </Sidebar>

      <RightWorkspace className="rs-right">
        <TopBar className="rs-top">
          <div className="rs-crumb">
            <span className="rs-crumb-root">Команда</span>
            <span className="rs-crumb-sep" aria-hidden="true">/</span>
            <strong>{!writable && parsed.section === 'meetings' ? 'Встречи' : SUBTITLES[parsed.section]}</strong>
          </div>
          <div className="rs-top-controls">
            {account ? <UserMenu account={account} logout={logout} /> : <>
            <span className="rs-avatar" aria-hidden="true">
              {actor.trim().slice(0, 1).toUpperCase() || 'Р'}
            </span>
            <div className="rs-role">
              <span>Участник</span>
              <Select size="sm" aria-label="Участник" value={actor} options={actorOptions} onChange={changeActor} />
            </div>
            </>}
          </div>
        </TopBar>

        <MainContent className="rs-main">
          {sandbox && (
            <SandboxBanner className="rs-card rs-sandbox-banner" aria-label="Локальный режим">
              <strong>Локальный режим</strong>
              <p>Данные сохраняются только в этом браузере.</p>
              <a className="rs-link-btn" href={SERVER_WORKSPACE} target="_blank" rel="noreferrer">Перейти в общее пространство</a>
            </SandboxBanner>
          )}
          <StageContainer key={parsed.section} className="rs-stage">
            <ShellErrorBoundary
              resetKey={currentUrl.pathname + currentUrl.search}
              title={SECTION_TITLES[parsed.section]}
              onHome={parsed.route === '/meetings' ? undefined : () => navigate('/meetings')}
            >
              {parsed.section === 'team' && account?.role === 'owner' && <Team account={account} />}
              {parsed.section === 'meetings' && writable && (
                <ConfirmationContext.Provider value={request}>
                  <AudioGuard.Provider value={audioActive}>
                    <MeetingImportScreen
                      key={JSON.stringify([account?.team.id, account?.user.id, actor])}
                      draft={meetingDraft}
                      aiParse={flags.aiParse}
                      embedded
                      shared={!sandbox}
                      initialSource={!sandbox && currentUrl.searchParams.get('source') === 'audio' ? 'audio' : undefined}
                      meetingId={parsed.meetingId}
                      navigate={navigate}
                    />
                  </AudioGuard.Provider>
                </ConfirmationContext.Provider>
              )}

              {parsed.section === 'protocol' && sandbox && (
                <section className="rs-card rs-sandbox-protocol">
                  <h1>Протокол встречи</h1>
                  <p className="rs-muted">Автоматический разбор протокола доступен в общем пространстве команды.</p>
                  <div className="rs-row-actions">
                    <a className="rs-btn" href={SERVER_WORKSPACE + '/protocols'} target="_blank" rel="noreferrer">Перейти в общее пространство</a>
                    <button type="button" className="rs-btn rs-btn-alt" onClick={() => navigate('/meetings')}>Импортировать встречу</button>
                  </div>
                </section>
              )}

              {parsed.section === 'protocol' && !sandbox && (
                <RemoteSlot
                  url={moduleUrls.protocol}
                  title="Протокол встречи"
                  mountKey={`protocol:${parsed.route}`}
                  context={{
                    ...hostAuth,
                    basePath: hashMode ? routeHref('') : '/',
                    route: parsed.route,
                    apiBaseUrl,
                    sandbox: Boolean(sandbox),
                    embedded: true,
                    flags: forwardedFlags,
                    navigate,
                    onChanged: services.notify,
                    services,
                  }}
                />
              )}

              {parsed.section === 'board' && (
                <RemoteSlot
                  url={moduleUrls.board}
                  title="Доска поручений"
                  mountKey={`board:${parsed.route}:${actor}`}
                  context={{
                    ...hostAuth,
                    basePath: hashMode ? routeHref('') : '/',
                    route: parsed.route,
                    actor,
                    apiBaseUrl,
                    sandbox: Boolean(sandbox),
                    embedded: true,
                    flags: forwardedFlags,
                    navigate,
                    services,
                  }}
                />
              )}

              {parsed.section === 'followup' && !flags.followup && (
                <DisabledSectionCard className="rs-card rs-disabled-section" aria-label="Раздел отключён">
                  <h1>Раздел «Сводка» недоступен</h1>
                  <p className="rs-muted">Сводка отключена для этой команды.</p>
                  <div className="rs-row-actions">
                    <ActionButton type="button" className="rs-btn" onClick={() => navigate('/meetings')}>
                      Перейти ко встречам
                    </ActionButton>
                  </div>
                </DisabledSectionCard>
              )}

              {parsed.section === 'followup' && flags.followup && (
                <RemoteSlot
                  url={moduleUrls.followup}
                  title="Сводка"
                  mountKey="followup"
                  context={{
                    ...hostAuth,
                    basePath: hashMode ? routeHref('') : '/',
                    apiBaseUrl,
                    sandbox: Boolean(sandbox),
                    embedded: true,
                    flags: forwardedFlags,
                    navigate,
                    services,
                  }}
                />
              )}

              {parsed.section === 'agenda' && (!flags.agenda || !writable) && (
                <DisabledSectionCard className="rs-card rs-disabled-section" aria-label="Раздел отключён">
                  <h1>Раздел «Повестка» недоступен</h1>
                  <p className="rs-muted">{!writable ? 'Повестки доступны владельцу и ведущему команды.' : 'Повестки отключены для этой команды.'}</p>
                  <div className="rs-row-actions">
                    <ActionButton type="button" className="rs-btn" onClick={() => navigate('/meetings')}>
                      Перейти ко встречам
                    </ActionButton>
                  </div>
                </DisabledSectionCard>
              )}

              {parsed.section === 'agenda' && writable && flags.agenda && (
                <AgendaScreen
                  id={parsed.id}
                  host={{
                    questionId: parsed.id === 'new' ? currentUrl.searchParams.get('questionId') : null,
                    embedded: true,
                    navigate,
                    services,
                  }}
                />
              )}

              {(parsed.section === 'sources' || (parsed.section === 'meetings' && !writable)) && (
                <SourcesScreen
                  key={currentUrl.pathname}
                  listPath={parsed.section === 'meetings' ? '/meetings' : '/sources'}
                  writable={writable}
                  followupEnabled={flags.followup}
                  meetingId={parsed.meetingId}
                  segmentId={parsed.section === 'sources' ? parsed.segmentId : undefined}
                  search={currentUrl.search}
                  services={services}
                  navigate={navigate}
                />
              )}
            </ShellErrorBoundary>
          </StageContainer>
        </MainContent>
      </RightWorkspace>

      {toast && (
        <ToastBanner role="status" className="rs-toast">
          {toast}
        </ToastBanner>
      )}
    </ShellLayout>
  )
}

export default function Shell() {
  const reduxContext = useContext(ReactReduxContext)
  const fallbackStore = useMemo(
    () => (reduxContext ? null : createWorkspaceStore({ flags: getEffectiveFeatureFlags() })),
    [reduxContext],
  )
  if (fallbackStore) {
    return (
      <Provider store={fallbackStore}>
        <ShellContent />
      </Provider>
    )
  }
  return <ShellContent />
}
