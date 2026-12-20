import { Button, ButtonBase, tokens, ReplicaMark, ReplicaGlobalStyles, Select } from '@replica/ui'
import { Global, css, keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Provider, ReactReduxContext } from 'react-redux'
import MeetingImportScreen, { prewarmMeetings, type MeetingDraft } from './MeetingImportScreen'
import { ConfirmationContext, useConfirmAction } from './ConfirmAction'
import { AudioGuard } from './AudioImport'
import AgendaScreen, { prewarmAgendas, type AgendaCache } from './AgendaScreen'
import { Access, Team, UserMenu, prewarmTeamMembers, useSession, type SessionControl, type TeamCache } from './Team'
import { Landing } from './Landing'
import { apiJson, expireTeamSession, createApiServices, getTeamBilling, switchTeam, type Identity } from './apiClient'
import { RemoteSlot, createRemoteWarmCache, prewarmRemoteSlot } from './RemoteSlot'
import { SourcesScreen, prewarmSources, type SourcesCache } from './SourcesScreen'
import { ShellErrorBoundary } from './ShellErrorBoundary'
import { createSandboxServices } from './sandboxServices'
import { pushShellRoute, shellIndex, shellRoute } from './shellRouting'
import {
  sandbox,
  brojsHost,
  configuredModuleUrls,
  configuredApp,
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

  .rs-shell {
    --replica-sticky-height: 68px;
    --replica-page-title: ${tokens.font.pageTitle};
  }
  .rs-main :is(button, input, textarea, a, [tabindex]) {
    scroll-margin-block: calc(var(--replica-sticky-height) + 12px) 16px;
  }
  .rs-shell .rs-skip {
    position: fixed;
    z-index: 40;
    top: 8px;
    left: 12px;
    padding: 12px 16px;
    background: var(--rs-lime);
    color: var(--rs-pine-dark);
    border-radius: 10px;
    transform: translateY(-150%);
  }
  .rs-shell .rs-skip:focus { transform: none; }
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
    transition:
      background-color ${replicaTheme.motion.fast} ease,
      color 240ms ease 110ms,
      transform 80ms var(--rs-ease);
  }

  .rs-nav-item svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    opacity: 0.92;
  }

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

  .rs-side-plan:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(216, 246, 162, 0.4);
  }

  .rs-side-plan-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-weight: 640;
    font-variant-numeric: tabular-nums;
  }

  .rs-side-plan-bar {
    height: 4px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.16);
    overflow: hidden;
  }

  .rs-side-plan-bar > i {
    display: block;
    height: 100%;
    border-radius: 999px;
    background: var(--rs-lime);
    transition: width 220ms var(--rs-ease);
  }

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

  .rs-crumb {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    overflow-wrap: anywhere;
    .rs-crumb-root {
      max-width: min(28vw, 320px);
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }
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
    outline: 2px solid var(--rs-pine);
    outline-offset: 2px;
  }

  .rs-side :is(a, button):focus-visible {
    outline-color: var(--rs-lime);
    outline-offset: -3px;
    &.rs-nav-on { outline-color: var(--rs-pine); }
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
      .rs-shell { --replica-sticky-height: 118px; }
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
    .rs-side-plan,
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

const shellEnterKeyframes = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

export const ShellLayout = styled.div`
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  min-height: 100vh;
  background: ${({ theme }) => resolveTheme(theme).paper};
  color: ${({ theme }) => resolveTheme(theme).ink};

  @media (prefers-reduced-motion: no-preference) {
    animation: ${shellEnterKeyframes} 300ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
  }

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
  background: var(--rs-paper);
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
  &:focus-visible { outline: 2px solid var(--rs-pine); outline-offset: -3px; }
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: clamp(20px, 3vw, 32px) clamp(14px, 3.5vw, 48px) 48px;
  min-width: 0;

  @media (max-width: 600px) {
    padding: 16px 12px 36px;
  }
`

const SETTLE_EASE = 'cubic-bezier(0.22, 0.61, 0.26, 1)'

const stageEnterKeyframes = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`

const headRiseKeyframes = keyframes`
  from {
    transform: translateY(8px);
  }
  to {
    transform: translateY(0);
  }
`

const crumbEnterKeyframes = keyframes`
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`

const CrumbTitle = styled.strong`
  display: inline-block;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${crumbEnterKeyframes} 360ms ${SETTLE_EASE} backwards;
  }
`

export const StageContainer = styled.div<{ $leaving?: boolean; $subview?: boolean }>`
  min-height: 240px;
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
  transition: opacity ${({ $subview }) => ($subview ? '115ms' : '160ms')} cubic-bezier(0.4, 0, 0.2, 1);

  @media (prefers-reduced-motion: no-preference) {
    &:not([data-leaving]):not(:has(.rs-remote-wrap)),
    &:not([data-leaving]) .rs-remote-wrap > .rs-remote-outlet:not([data-pending]):not([data-from-loading]) {
      animation: ${stageEnterKeyframes} ${({ $subview }) => ($subview ? '320ms' : '440ms')} ${SETTLE_EASE} backwards;
    }

    &:not([data-leaving]) :is(.ri-pagehead, .rs-pagehead, .ra-heading),
    &:not([data-leaving]) .rs-remote-wrap > .rs-remote-outlet:not([data-pending]):not([data-from-loading]) header:has(h1) {
      animation: ${headRiseKeyframes} ${({ $subview }) => ($subview ? '340ms' : '460ms')} ${SETTLE_EASE} backwards;
    }
  }

  &[data-leaving] {
    animation: none;
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    opacity: 1;
    transition: none;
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

function viewTransitionKey(route: ParsedRoute): string {
  switch (route.section) {
    case 'meetings':
      return route.meetingId ? 'meetings:detail' : 'meetings:list'
    case 'agenda':
      return route.id ? 'agenda:detail' : 'agenda:list'
    case 'sources':
      return route.meetingId ? 'sources:detail' : 'sources:list'
    case 'board':
      return route.route.startsWith('/board/tasks/') ? 'board:detail' : 'board:list'
    default:
      return route.section
  }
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

function ShellContent({ sessionControl }: { sessionControl: SessionControl }) {
  const dispatch = useWorkspaceDispatch()
  const legacyActor = useWorkspaceSelector(selectActor)
  const roles = useWorkspaceSelector(selectRoles)
  const actorOptions = roles.map((value) => ({ value, label: value }))
  const toast = useWorkspaceSelector(selectToast)
  const flags = useWorkspaceSelector(selectFlags)

  const mainRef = useRef<HTMLElement>(null)
  const [locationPath, setLocationPath] = useState(shellRoute)
  const apiBaseUrl = getEffectiveApiBaseUrl()
  const { session, account, setSession, retry } = sessionControl
  const actor = account?.user.name ?? legacyActor
  const writable = !account || account.role === 'owner' || account.role === 'lead'
  const sessionScopeKey = JSON.stringify([
    account?.team.id ?? null,
    account?.user.id ?? null,
    account?.role ?? null,
    actor,
    Boolean(sandbox),
    apiBaseUrl,
  ])
  // Only keep unsaved draft and warm caches while this exact identity owns the shell.
  const meetingDraft = useMemo<MeetingDraft>(() => ({}), [session, sessionScopeKey])
  const agendaCache = useMemo<AgendaCache>(() => ({}), [session, sessionScopeKey])
  const sourcesCache = useMemo<SourcesCache>(() => ({}), [session, sessionScopeKey])
  const teamCache = useMemo<TeamCache>(() => ({}), [session, sessionScopeKey])
  const remoteWarmCache = useMemo(() => createRemoteWarmCache(), [session, sessionScopeKey])
  useEffect(() => () => remoteWarmCache.dispose(), [remoteWarmCache])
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

  const logoutPending = useRef(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const setShell = useCallback((node: HTMLDivElement | null) => {
    if (node) node.inert = loggingOut
  }, [loggingOut])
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
    if (logoutPending.current) return
    const url = sourceRouteWithReturn(nextPath)
    const path = url.pathname + url.search
    const proceed = () => {
      if (path !== shellRoute() || (hashMode && !audioActive.current)) {
        pushShellRoute(path)
      }
      setLocationPath(path)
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
    // Mark the initial entry too, so Back can return to it without replacing the host state.
    if (shellIndex() === undefined) {
      window.history.replaceState({ ...window.history.state, replicaShellIndex: 0 }, '')
    }
    const currentIndex = () => navigation?.currentEntry?.index ?? shellIndex()
    let originalIndex = currentIndex()
    let handled = locationPath
    let approved: string | undefined
    const onPopState = () => {
      const next = shellRoute()
      const entry = navigation?.currentEntry
      const index = currentIndex()
      if (next === locationPath) originalIndex = index
      if (next === handled) return
      handled = next
      if (next === locationPath) return
      if (!logoutPending.current && (next === approved || !needsConfirmation(next))) {
        setLocationPath(next)
        return
      }

      // Restore the current entry while the user decides. Replay only the accepted traversal.
      const delta = originalIndex !== undefined && index !== undefined ? index - originalIndex : 0
      if (delta) window.history.go(-delta)
      else {
        window.history.replaceState({ ...window.history.state, replicaShellIndex: originalIndex }, '', routeHref(locationPath))
        handled = locationPath
      }
      if (logoutPending.current) return
      confirmNavigation(() => {
        // A second hash edit can replace the forward entry while the dialog is open.
        const sameEntry = !navigation || (entry && navigation.entries()[entry.index]?.key === entry.key)
        if (delta && currentIndex() === originalIndex && sameEntry) {
          approved = next
          window.history.go(delta)
        } else {
          pushShellRoute(next)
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
  const canViewTeam = Boolean(account && account.role !== 'viewer')
  const requested = parseRoute(account && (home || accessRoute) ? '/meetings' : currentUrl.pathname)
  const parsed = requested.section === 'team' && !canViewTeam
    ? parseRoute('/meetings') : requested
  const invite = /^\/invite\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]
  const resetToken = /^\/reset-password\/([^/]+)\/?$/.exec(currentUrl.pathname)?.[1]

  const [displayedPath, setDisplayedPath] = useState(locationPath)
  const [stageLeaving, setStageLeaving] = useState(false)
  const [subviewTransition, setSubviewTransition] = useState(false)
  const displayedUrl = new URL(displayedPath, location.origin)
  const displayedHome = displayedUrl.pathname === '/'
  const displayedAccess = displayedUrl.pathname === '/login' || displayedUrl.pathname === '/register'
  const displayedRequested = parseRoute(account && (displayedHome || displayedAccess) ? '/meetings' : displayedUrl.pathname)
  const displayedParsed = displayedRequested.section === 'team' && !canViewTeam
    ? parseRoute('/meetings') : displayedRequested

  const moduleUrls = useMemo(
    () => ({
      protocol: useCdnRemotes
        ? configuredModuleUrls.protocol
        : import.meta.env.VITE_PROTOCOL_MODULE_URL || '/modules/protocol/index.js',
      board: useCdnRemotes
        ? configuredModuleUrls.board
        : import.meta.env.VITE_BOARD_MODULE_URL || '/modules/board/index.js',
      followup: useCdnRemotes
        ? configuredModuleUrls.followup
        : import.meta.env.VITE_FOLLOWUP_MODULE_URL || '/modules/followup/index.js',
    }),
    [useCdnRemotes],
  )

  const forwardedFlags = useMemo(() => ({ ...flags, auth: Boolean(account) }), [flags, account])
  const onUnauthorized = useCallback(() => {
    remoteWarmCache.dispose()
    expireTeamSession()
    setSession('login')
  }, [remoteWarmCache, setSession])
  const hostAuth = useMemo(
    () =>
      account
        ? {
            auth: { user: account.user, team: { id: account.team.id }, role: account.role, permissions: account.permissions },
            onUnauthorized,
          }
        : {},
    [account, onUnauthorized],
  )

  const billing = useMemo(
    () =>
      account?.team.plan
        ? {
            plan: account.team.plan,
            monthlyRunsUsed: account.team.monthlyRunsUsed ?? 0,
            monthlyRunsLimit: account.team.monthlyRunsLimit ?? (account.team.plan === 'free' ? 3 : 30),
          }
        : undefined,
    [account?.team.plan, account?.team.monthlyRunsUsed, account?.team.monthlyRunsLimit],
  )

  const accountRef = useRef(account)
  accountRef.current = account

  useEffect(() => {
    if (!account || sandbox) return
    const teamId = account.team.id
    return services.subscribe('run', () => {
      void getTeamBilling(apiBaseUrl).then(fresh => {
        const current = accountRef.current
        if (!fresh || !current || current.team.id !== teamId) return
        if (
          current.team.plan === fresh.plan &&
          current.team.monthlyRunsUsed === fresh.monthlyRunsUsed &&
          current.team.monthlyRunsLimit === fresh.monthlyRunsLimit
        ) {
          return
        }
        setSession({
          ...current,
          team: {
            ...current.team,
            plan: fresh.plan,
            monthlyRunsUsed: fresh.monthlyRunsUsed,
            monthlyRunsLimit: fresh.monthlyRunsLimit,
          },
        })
      })
    })
  }, [account, apiBaseUrl, services, setSession])

  const buildRemoteConfig = useCallback(
    (target: ParsedRoute, search = '') => {
      const basePath = hashMode ? routeHref('') : '/'
      const teamScope = account?.team.id ?? 'legacy'
      if (target.section === 'protocol' && !sandbox) {
        return {
          cacheSlot: 'protocol' as const,
          url: moduleUrls.protocol,
          title: 'Протокол встречи',
          mountKey: `protocol:${teamScope}:${target.route}`,
          context: {
            ...hostAuth,
            basePath,
            route: target.route,
            apiBaseUrl,
            sandbox: Boolean(sandbox),
            embedded: true,
            registryOnly: true,
            flags: forwardedFlags,
            appConfig: configuredApp,
            navigate,
            onChanged: services.notify,
            services,
          },
        }
      }
      if (target.section === 'board') {
        return {
          cacheSlot: 'board' as const,
          url: moduleUrls.board,
          title: 'Доска поручений',
          mountKey: `board:${teamScope}:${target.route}:${actor}`,
          context: {
            ...hostAuth,
            basePath,
            route: target.route,
            actor,
            apiBaseUrl,
            sandbox: Boolean(sandbox),
            embedded: true,
            flags: forwardedFlags,
            appConfig: configuredApp,
            navigate,
            services,
          },
        }
      }
      if (target.section === 'followup' && flags.followup) {
        const followupRoute = search ? `${target.route}${search}` : target.route
        return {
          cacheSlot: 'followup' as const,
          url: moduleUrls.followup,
          title: 'Сводка',
          mountKey: `followup:${teamScope}:${billing?.plan ?? 'default'}${search}`,
          context: {
            ...hostAuth,
            basePath,
            route: followupRoute,
            actor,
            ...(billing ? { billing } : {}),
            apiBaseUrl,
            sandbox: Boolean(sandbox),
            embedded: true,
            flags: forwardedFlags,
            appConfig: configuredApp,
            navigate,
            services,
          },
        }
      }
      return null
    },
    [account?.team.id, actor, apiBaseUrl, billing, flags.followup, forwardedFlags, hashMode, hostAuth, moduleUrls, navigate, services],
  )

  const buildRemoteConfigRef = useRef(buildRemoteConfig)
  buildRemoteConfigRef.current = buildRemoteConfig

  const parsedId = parsed.section === 'agenda' ? parsed.id : undefined
  const parsedMeetingId = 'meetingId' in parsed ? parsed.meetingId : undefined
  const nextViewKey = viewTransitionKey(parsed)
  const displayedViewKey = viewTransitionKey(displayedParsed)
  const parsedRef = useRef(parsed)
  parsedRef.current = parsed

  useEffect(() => {
    if (locationPath === displayedPath) {
      setStageLeaving(false)
      return
    }
    const reduced = typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const sameSection = parsed.section === displayedParsed.section
    const sameView = nextViewKey === displayedViewKey
    if (reduced || sameView || session === 'login') {
      setStageLeaving(false)
      setSubviewTransition(false)
      setDisplayedPath(locationPath)
      if (!sameSection) window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }
    // Start importing and mounting the clicked remote section or fetching local tab data
    // in parallel with the outgoing fade.
    const nextRemote = buildRemoteConfigRef.current(parsedRef.current, currentUrl.search)
    if (nextRemote) {
      // A subview shares the visible slot. Only replace it when the fade commits,
      // since Back can still cancel the transition and reuse the current DOM.
      if (!sameSection) prewarmRemoteSlot(remoteWarmCache, nextRemote)
    } else if (parsed.section === 'team' && canViewTeam && !teamCache.members) {
      void prewarmTeamMembers(teamCache)
    } else if (parsed.section === 'agenda' && writable && flags.agenda && !parsedId && !agendaCache.agendas) {
      void prewarmAgendas(agendaCache, services)
    } else if (
      (parsed.section === 'sources' || (parsed.section === 'meetings' && !writable)) &&
      !parsedMeetingId &&
      !sourcesCache.meetings
    ) {
      void prewarmSources(sourcesCache, services)
    } else if (parsed.section === 'meetings' && writable && !parsedMeetingId && (!meetingDraft.meetings || !meetingDraft.loadedAt)) {
      void prewarmMeetings(meetingDraft, !sandbox)
    }
    const isSubview = sameSection
    setSubviewTransition(isSubview)
    setStageLeaving(true)
    const timer = window.setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'auto' })
      setDisplayedPath(locationPath)
      setStageLeaving(false)
    }, isSubview ? 120 : 165)
    return () => window.clearTimeout(timer)
  }, [
    locationPath,
    displayedPath,
    parsed.section,
    parsed.route,
    parsedId,
    parsedMeetingId,
    nextViewKey,
    displayedViewKey,
    displayedParsed.section,
    session,
    account?.role,
    canViewTeam,
    writable,
    flags.agenda,
    services,
    remoteWarmCache,
    teamCache,
    agendaCache,
    sourcesCache,
    meetingDraft,
  ])

  const activeNavRef = useRef<HTMLAnchorElement>(null)
  const markerRef = useRef<HTMLSpanElement>(null)

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.key === 'team') return canViewTeam
        if (item.key === 'agenda' && (!flags.agenda || !writable)) return false
        if (item.key === 'followup' && !flags.followup) return false
        return true
      }),
    [flags.agenda, flags.followup, writable, canViewTeam],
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

  function onNavClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(href)
  }

  const brandHome = '/meetings'
  const audioPath = '/meetings?source=audio'
  const displayedRemote = buildRemoteConfig(displayedParsed, displayedUrl.search)

  const [switchingTeam, setSwitchingTeam] = useState(false)

  const applyAccountUpdate = useCallback(
    (next: Identity, toastText?: string) => {
      const teamChanged = next.team.id !== account?.team.id
      if (teamChanged) {
        remoteWarmCache.dispose()
      } else {
        teamCache.members = undefined
        teamCache.loadedAt = undefined
      }
      setSession(next)
      if (teamChanged && parsed.section === 'team' && next.role === 'viewer') {
        navigate('/meetings')
      }
      if (toastText) showToast(toastText)
    },
    [account?.team.id, navigate, parsed.section, remoteWarmCache, setSession, showToast, teamCache],
  )

  const performTeamSwitch = useCallback(
    async (teamId: string) => {
      if (switchingTeam || teamId === account?.team.id) return
      setSwitchingTeam(true)
      try {
        const next = await switchTeam(teamId, apiBaseUrl)
        applyAccountUpdate(next, `Переключено на команду «${next.team.name}»`)
      } catch {
        showToast('Не удалось переключить команду. Повторите попытку.')
      } finally {
        setSwitchingTeam(false)
      }
    },
    [account?.team.id, apiBaseUrl, applyAccountUpdate, showToast, switchingTeam],
  )

  const handleSwitchTeam = useCallback(
    (teamId: string) => {
      if (switchingTeam || teamId === account?.team.id) return
      if (!audioActive.current) {
        void performTeamSwitch(teamId)
        return
      }
      request({
        title: 'Переключить команду без сохранения?',
        description: 'Несохранённая аудиозапись и правки будут потеряны.',
        label: 'Переключить команду',
        onConfirm: () => {
          void performTeamSwitch(teamId)
        },
      })
    },
    [account?.team.id, performTeamSwitch, request, switchingTeam],
  )

  function logout() {
    if (logoutPending.current) return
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
    if (logoutPending.current) return
    logoutPending.current = true
    setLoggingOut(true)
    try {
      await apiJson('/auth/logout', {})
      onUnauthorized()
    } catch {
      showToast('Не удалось выйти. Повторите попытку.')
    } finally {
      logoutPending.current = false
      setLoggingOut(false)
    }
  }

  if (session !== 'legacy' && (!account || invite || resetToken)) {
    const guestStyles = <Global styles={css`body { margin: 0; }`} />
    if (session === 'login' && home) {
      return <>{guestStyles}<Landing onLogin={() => navigate('/login')} onRegister={() => navigate('/register')} /></>
    }
    return <>{guestStyles}<Access
      key={invite ?? resetToken ?? 'access'}
      session={session}
      invite={invite}
      resetToken={resetToken}
      retry={retry}
      guestEmail={accessRoute ? guestEmail : undefined}
      initialRegister={currentUrl.pathname === '/register'}
      navigateGuest={accessRoute ? navigate : undefined}
      onSuccess={next => {
        if (invite || resetToken || accessRoute) {
          window.history.replaceState(window.history.state, '', routeHref('/meetings'))
          setLocationPath('/meetings')
        }
        setSession(next)
      }}
    /></>
  }

  return (
    <>
    <ShellLayout className="rs-shell" ref={setShell} aria-hidden={loggingOut || undefined}>
      <ReplicaGlobalStyles />
      {dialog}
      <Global styles={shellGlobalStyles} />
      <ButtonBase className="rs-skip" onClick={() => {
        mainRef.current?.focus({ preventScroll: true })
        window.scrollTo({ top: 0 })
      }}>К содержимому</ButtonBase>
      <Sidebar className="rs-side" aria-label="Навигация Реплики">
        <SidebarInner className="rs-side-inner">
          <div className="rs-brand-row">
            <a
              className="rs-brand"
              href={routeHref(brandHome)}
              onClick={(e) => onNavClick(e, brandHome)}
            >
              <ReplicaMark className="rs-logo" size={34} inverted />
              Реплика
            </a>
            {account ? (
              <div className="rs-mobile-role">
                <UserMenu
                  mobile
                  account={account}
                  logout={logout}
                  onSwitchTeam={handleSwitchTeam}
                  onAccountUpdated={applyAccountUpdate}
                  switchingTeam={switchingTeam}
                />
              </div>
            ) :
            <div className="rs-mobile-role rs-mobile-role-picker">
              <span>Роль</span>
              <Select size="sm" aria-label="Участник (мобильный)" value={actor} options={actorOptions} onChange={changeActor} />
            </div>}
          </div>

          <div className="rs-space">{account?.team.name || configuredApp.workspaceName || 'Рабочее пространство'}</div>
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

          {!sandbox && billing && canViewTeam && (
            <a
              className="rs-side-plan"
              href={routeHref('/team')}
              onClick={(event) => onNavClick(event, '/team')}
              title="Тариф и лимиты авторазборов команды"
            >
              <span className="rs-side-plan-row">
                <span>{billing.plan === 'team' ? 'Team' : 'Free'}</span>
                <span>{billing.monthlyRunsUsed} / {billing.monthlyRunsLimit}</span>
              </span>
              <span className="rs-side-plan-bar" aria-hidden="true">
                <i
                  style={{
                    width: `${Math.min(100, Math.round((100 * billing.monthlyRunsUsed) / Math.max(1, billing.monthlyRunsLimit)))}%`,
                  }}
                />
              </span>
            </a>
          )}

          {!sandbox && writable && (
            <div
              className="rs-side-foot"
              data-hidden={parsed.section === 'meetings' || parsed.section === 'protocol' ? 'true' : undefined}
              aria-hidden={parsed.section === 'meetings' || parsed.section === 'protocol' ? true : undefined}
            >
              <AudioLink
                href={routeHref(audioPath)}
                tabIndex={parsed.section === 'meetings' || parsed.section === 'protocol' ? -1 : undefined}
                onClick={(event) => onNavClick(event, audioPath)}
              >
                Загрузить аудио
              </AudioLink>
            </div>
          )}
        </SidebarInner>
      </Sidebar>

      <RightWorkspace className="rs-right">
        <TopBar className="rs-top">
          <div className="rs-crumb">
            <span className="rs-crumb-root" title={account?.team.name}>{account?.team.name ?? 'Команда'}</span>
            <span className="rs-crumb-sep" aria-hidden="true">/</span>
            <CrumbTitle key={parsed.section}>{!writable && parsed.section === 'meetings' ? 'Встречи' : SUBTITLES[parsed.section]}</CrumbTitle>
          </div>
          <div className="rs-top-controls">
            {account ? (
              <UserMenu
                account={account}
                logout={logout}
                onSwitchTeam={handleSwitchTeam}
                onAccountUpdated={applyAccountUpdate}
                switchingTeam={switchingTeam}
              />
            ) : <>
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

        <MainContent ref={mainRef} tabIndex={-1} className="rs-main">
          {sandbox && (
            <SandboxBanner className="rs-card rs-sandbox-banner" aria-label="Локальный режим">
              <strong>Локальный режим</strong>
              <p>Данные сохраняются только в этом браузере.</p>
              <a className="rs-link-btn" href={SERVER_WORKSPACE} target="_blank" rel="noreferrer">Перейти в общее пространство</a>
            </SandboxBanner>
          )}
          <StageContainer
            key={displayedViewKey}
            $leaving={stageLeaving}
            $subview={subviewTransition}
            data-leaving={stageLeaving ? '' : undefined}
            className="rs-stage"
          >
            <ShellErrorBoundary
              resetKey={displayedUrl.pathname + displayedUrl.search}
              title={SECTION_TITLES[displayedParsed.section]}
              onHome={displayedParsed.route === '/meetings' ? undefined : () => navigate('/meetings')}
            >
              {displayedParsed.section === 'team' && canViewTeam && account && (
                <Team key={account.team.id} account={account} cache={teamCache} onAccountUpdated={applyAccountUpdate} />
              )}
              {displayedParsed.section === 'meetings' && writable && (
                <ConfirmationContext.Provider value={request}>
                  <AudioGuard.Provider value={audioActive}>
                    <MeetingImportScreen
                      key={JSON.stringify([account?.team.id, account?.user.id, actor])}
                      draft={meetingDraft}
                      aiParse={flags.aiParse}
                      embedded
                      shared={!sandbox}
                      teamMode={Boolean(account)}
                      canInvite={account?.role === 'owner'}
                      initialSource={!sandbox && displayedUrl.searchParams.get('source') === 'audio' ? 'audio' : undefined}
                      prefill={
                        displayedUrl.searchParams.get('agendaId') || displayedUrl.searchParams.get('title')
                          ? {
                              agendaId: displayedUrl.searchParams.get('agendaId') ?? undefined,
                              title: displayedUrl.searchParams.get('title') ?? undefined,
                              meetingDate: displayedUrl.searchParams.get('date') ?? undefined,
                              participants: displayedUrl.searchParams.get('participants') ?? undefined,
                            }
                          : undefined
                      }
                      meetingId={displayedParsed.meetingId}
                      navigate={navigate}
                    />
                  </AudioGuard.Provider>
                </ConfirmationContext.Provider>
              )}

              {displayedParsed.section === 'protocol' && sandbox && (
                <section className="rs-card rs-sandbox-protocol">
                  <h1>Протокол встречи</h1>
                  <p className="rs-muted">Автоматический разбор протокола доступен в общем пространстве команды.</p>
                  <div className="rs-row-actions">
                    <Button as="a" href={SERVER_WORKSPACE + '/protocols'} target="_blank" rel="noreferrer">Перейти в общее пространство</Button>
                    <Button type="button" variant="secondary" onClick={() => navigate('/meetings')}>Импортировать встречу</Button>
                  </div>
                </section>
              )}

              {displayedRemote && (
                <RemoteSlot
                  url={displayedRemote.url}
                  title={displayedRemote.title}
                  mountKey={displayedRemote.mountKey}
                  warmCache={remoteWarmCache}
                  cacheSlot={displayedRemote.cacheSlot}
                  context={displayedRemote.context}
                />
              )}

              {displayedParsed.section === 'followup' && !flags.followup && (
                <DisabledSectionCard className="rs-card rs-disabled-section" aria-label="Раздел отключён">
                  <h1>Раздел «Сводка» недоступен</h1>
                  <p className="rs-muted">Сводка отключена для этой команды.</p>
                  <div className="rs-row-actions">
                    <Button type="button" onClick={() => navigate('/meetings')}>
                      Перейти ко встречам
                    </Button>
                  </div>
                </DisabledSectionCard>
              )}

              {displayedParsed.section === 'agenda' && (!flags.agenda || !writable) && (
                <DisabledSectionCard className="rs-card rs-disabled-section" aria-label="Раздел отключён">
                  <h1>Раздел «Повестка» недоступен</h1>
                  <p className="rs-muted">{!writable ? 'Повестки доступны владельцу и ведущему команды.' : 'Повестки отключены для этой команды.'}</p>
                  <div className="rs-row-actions">
                    <Button type="button" onClick={() => navigate('/meetings')}>
                      Перейти ко встречам
                    </Button>
                  </div>
                </DisabledSectionCard>
              )}

              {displayedParsed.section === 'agenda' && writable && flags.agenda && (
                <AgendaScreen
                  id={displayedParsed.id}
                  host={{
                    questionId: displayedParsed.id === 'new' ? displayedUrl.searchParams.get('questionId') : null,
                    taskId: displayedParsed.id === 'new' ? displayedUrl.searchParams.get('taskId') : null,
                    teamMode: Boolean(account),
                    embedded: true,
                    aiParseEnabled: flags.aiParse,
                    navigate,
                    services,
                    cache: agendaCache,
                  }}
                />
              )}

              {(displayedParsed.section === 'sources' || (displayedParsed.section === 'meetings' && !writable)) && (
                <SourcesScreen
                  key={displayedUrl.pathname}
                  listPath={displayedParsed.section === 'meetings' ? '/meetings' : '/sources'}
                  writable={writable}
                  canContribute={!sandbox && (account ? account.role !== 'viewer' : true)}
                  followupEnabled={flags.followup}
                  meetingId={displayedParsed.meetingId}
                  segmentId={displayedParsed.section === 'sources' ? displayedParsed.segmentId : undefined}
                  search={displayedUrl.search}
                  services={services}
                  navigate={navigate}
                  cache={sourcesCache}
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
    {loggingOut && <ToastBanner role="status">Выходим из аккаунта…</ToastBanner>}
    </>
  )
}

function ShellWithOwnSession() {
  const flags = useWorkspaceSelector(selectFlags)
  const sessionControl = useSession(flags.auth, getEffectiveApiBaseUrl())
  return <ShellContent sessionControl={sessionControl} />
}

export default function Shell({ sessionControl }: { sessionControl?: SessionControl } = {}) {
  const reduxContext = useContext(ReactReduxContext)
  const fallbackStore = useMemo(
    () => (reduxContext ? null : createWorkspaceStore({ flags: getEffectiveFeatureFlags() })),
    [reduxContext],
  )
  const content = sessionControl ? <ShellContent sessionControl={sessionControl} /> : <ShellWithOwnSession />
  if (fallbackStore) {
    return (
      <Provider store={fallbackStore}>
        {content}
      </Provider>
    )
  }
  return content
}
