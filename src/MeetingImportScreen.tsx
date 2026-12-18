/// <reference types="vite/client" />

import { ActionPill, Button, ButtonBase, Combobox, ConfirmDialog, DatePicker, FileDropzone, ProgressBar, SearchField, Select, Tabs, TextArea, TextField, formatUtcOffset, getTimeZoneOptions, timeZoneOffsetMinutes, type ComboboxOption } from '@replica/ui'
import { AudioImport, timecode } from './AudioImport'
import * as audioApi from './audioApi'
import { apiJson } from './apiClient'
import { Global, css } from '@emotion/react'
import styled from '@emotion/styled'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import type { SavedMeeting } from './meetingStorage'
import { sharedMeetings, localMeetings, protocolLimit, protocolHref, type MeetingAccess, type MeetingSummary, type RunProgressEvent } from './meetingApi'
import { parseText, readTranscriptFile, type ParsedTranscript } from './transcriptImport'
import { sandbox, SERVER_WORKSPACE, routeHref } from './releaseRuntime'
import { replicaTheme, resolveTheme, shimmerKeyframes, viewEnterKeyframes } from './theme'

export type MeetingDraft = {
  current?: { title: string; meetingDate: string; timeZone: string; participants: string; text: string }
  meetings?: MeetingSummary[]
  loadedAt?: number
  pending?: Promise<MeetingSummary[]>
  byId?: Map<string, SavedMeeting>
  pendingError?: { meetingId: string; text: string; planLimit: boolean }
}

function isPlanLimitError(issue: unknown): boolean {
  if (!issue || typeof issue !== 'object') return false
  const rec = issue as { status?: unknown; code?: unknown }
  return rec.status === 402 || rec.code === 'plan_limit_exceeded'
}

export function prewarmMeetings(draft: MeetingDraft, shared: boolean): Promise<MeetingSummary[]> {
  if (draft.pending) return draft.pending
  const access = shared ? sharedMeetings : localMeetings
  const promise = access
    .list()
    .then((items) => {
      draft.meetings = items
      draft.loadedAt = Date.now()
      return items
    })
    .finally(() => {
      if (draft.pending === promise) draft.pending = undefined
    })
  draft.pending = promise
  void promise.catch(() => {})
  return promise
}

export type MeetingPrefill = {
  agendaId?: string
  title?: string
  meetingDate?: string
  participants?: string
}

type ImportRoute = {
  draft?: MeetingDraft
  aiParse?: boolean
  initialSource?: 'audio'
  meetingId?: string
  segmentId?: string
  shared?: boolean
  embedded?: boolean
  teamMode?: boolean
  canInvite?: boolean
  prefill?: MeetingPrefill
  navigate?: (path: string) => void
}
type Field = 'title' | 'meetingDate' | 'timeZone' | 'transcript'
type Errors = Partial<Record<Field, string>>
type MeetingStatusFilter = 'all' | 'ready' | 'draft' | 'published' | 'archived'

const importGlobalStyles = css`
  .replica-import {
    --ri-ink: ${replicaTheme.ink};
    --ri-muted: ${replicaTheme.muted};
    --ri-paper: ${replicaTheme.paper};
    --ri-panel: ${replicaTheme.surface};
    --ri-line: ${replicaTheme.line};
    --ri-border: ${replicaTheme.border};
    --ri-border-strong: ${replicaTheme.borderStrong};
    --ri-shadow: ${replicaTheme.shadows.card};
    --ri-shadow-hover: ${replicaTheme.shadows.cardHover};
    --ri-pine: ${replicaTheme.pine};
    --ri-pine-hover: ${replicaTheme.pineHover};
    --ri-red: ${replicaTheme.red};
    --ri-ease: ${replicaTheme.motion.ease};
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    font: 15px/1.5 Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
    color: var(--ri-ink);
  }

  main.replica-import {
    max-width: 1180px;
    padding: 2rem 1.25rem;
    margin: 0 auto;
  }

  section.replica-import {
    padding: 0;
    margin: 0;
  }

  .replica-import *,
  .replica-import *::before,
  .replica-import *::after {
    box-sizing: border-box;
  }

  .replica-import .ri-pagehead {
    margin-bottom: 24px;
  }

  .replica-import .ri-eyebrow {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.4;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ri-muted);
  }

  .replica-import h1 {
    margin: 0;
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
    line-height: 1.12;
    letter-spacing: -0.045em;
    font-weight: 700;
    color: var(--ri-ink);
    overflow-wrap: anywhere;
  }

  .replica-import h2 {
    margin: 0 0 16px;
    font-size: 20px;
    line-height: 1.25;
    letter-spacing: -0.03em;
    color: var(--ri-ink);
  }

  .replica-import p {
    margin: 6px 0 0;
  }

  .replica-import .ri-pagehead .ri-muted { margin-top: 8px; }

  .replica-import .ri-muted {
    color: var(--ri-muted);
    font-size: 14px;
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-sr-only {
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

  .replica-import .ri-back {
    margin: 0 0 12px;
  }

  .replica-import a {
    color: var(--ri-pine);
    font-weight: 620;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }

  .replica-import a:hover {
    color: var(--ri-pine-hover);
    text-decoration-color: var(--ri-pine-hover);
  }

  .replica-import .ri-back a { font-size: 14px; font-weight: 640; }

  .replica-import .ri-back a,
  .replica-import .ri-protocol-link a {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
  }

  .replica-import .ri-plan-alert {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    margin-top: 12px;
    padding: 12px 14px;
    border-radius: 12px;
    background: #fef4e2;
    border: 1px solid rgba(200, 132, 29, 0.28);
    color: #8a560f;
    font-size: 13.5px;
    line-height: 1.45;
  }

  .replica-import .ri-agenda-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    margin-bottom: 14px;
    padding: 10px 14px;
    border-radius: 12px;
    background: #eff6ec;
    border: 1px solid rgba(16, 63, 54, 0.16);
    color: var(--ri-pine);
    font-size: 13.5px;
  }

  .replica-import .ri-workspace-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.35fr) minmax(290px, 0.85fr);
    gap: 20px;
    align-items: start;
    min-width: 0;
  }

  .replica-import .ri-form-col,
  .replica-import .ri-list-col {
    min-width: 0;
  }

  .replica-import .ri-saved-card {
    position: sticky;
    top: 88px;
  }

  .replica-import .ri-card {
    margin-block: 0 20px;
    padding: 24px;
    border: 1px solid var(--ri-border);
    border-radius: 16px;
    background: var(--ri-panel);
    box-shadow: var(--ri-shadow);
    min-width: 0;
  }

  .replica-import .ri-workspace-grid .ri-card:last-child {
    margin-bottom: 0;
  }

  .replica-import .ri-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }

  .replica-import .ri-card-head h2 {
    margin: 0;
  }

  .replica-import .ri-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    padding: 2px 9px;
    border-radius: 999px;
    background: #edf3ea;
    color: var(--ri-pine);
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .replica-import fieldset {
    display: grid;
    gap: 16px;
    min-width: 0;
    margin: 0;
    border: 0;
    padding: 0;
  }

  .replica-import legend {
    margin-bottom: 16px;
    padding: 0;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.25;
    letter-spacing: -0.03em;
    color: var(--ri-ink);
  }

  .replica-import .ri-grid-2 {
    display: grid;
    align-items: start;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    gap: 16px;
    min-width: 0;
  }

  .replica-import .ri-stack {
    display: grid;
    gap: 16px;
    min-width: 0;
  }

  .replica-import button[aria-haspopup], .replica-import [role="tab"] {
    appearance: none;
  }

  .replica-import .ri-sources,
  .replica-import .ri-stack > *,
  .replica-import .ri-segments > li {
    min-width: 0;
  }

  .replica-import .ri-sources [role="tablist"] {
    position: relative;
    gap: 4px;
    padding: 4px;
    background: #edf3ea;
    border: 0;
    border-radius: 14px;
  }

  .replica-import .ri-sources [role="tab"] {
    flex: 1;
    justify-content: center;
    min-height: 40px;
    padding: 8px 3px;
    border-radius: 10px;
  }

  .replica-import .ri-sources [role="tab"]::after {
    display: none;
  }

  .replica-import .ri-sources [role="tab"][aria-selected="true"] {
    background: var(--ri-pine);
    color: white;
  }

  @supports selector(:has(*)) {
    .replica-import .ri-sources [role="tablist"]::before {
      content: '';
      position: absolute;
      inset: 4px auto 4px 4px;
      width: calc((100% - 12px) / 2);
      border-radius: 10px;
      pointer-events: none;
      background: var(--ri-pine);
    }
    .replica-import .ri-sources [role="tablist"]:has(> :nth-child(3))::before {
      width: calc((100% - 16px) / 3);
    }
    .replica-import .ri-sources [role="tablist"]:has(> :nth-child(2)[aria-selected="true"])::before {
      transform: translateX(calc(100% + 4px));
    }
    .replica-import .ri-sources [role="tablist"]:has(> :nth-child(3)[aria-selected="true"])::before {
      transform: translateX(calc(200% + 8px));
    }
    .replica-import .ri-sources [role="tab"][aria-selected="true"] { background: transparent; }
    @media (prefers-reduced-motion: no-preference) {
      .replica-import .ri-sources [role="tablist"]::before { transition: transform ${replicaTheme.motion.enter} ${replicaTheme.motion.switchEase}; }
    }
  }

  .replica-import .ri-sources [role="tab"]:focus-visible {
    outline: 2px solid var(--ri-pine-hover);
    outline-offset: 1px;
  }

  .replica-import .ri-details {
    container-type: inline-size;
    padding-top: 16px;
    border-top: 1px solid var(--ri-line);
  }

  @container (max-width: 475px) {
    .replica-import .ri-grid-2 { grid-template-columns: minmax(0, 1fr); }
  }

  .replica-import .ri-stack > p {
    margin: 0;
  }

  .replica-import .ri-stack > .ri-segments li {
    display: grid;
    gap: 8px;
    grid-template-columns: minmax(0, 1fr);
  }

  .replica-import .ri-file-name {
    display: inline-flex;
    align-items: center;
    width: fit-content;
    max-width: 100%;
    padding: 3px 10px;
    border-radius: 999px;
    background: #e7f0e4;
    color: var(--ri-pine);
    font-size: 12.5px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 40px;
    padding: 9px 16px;
    border: 1.5px solid #cfd9d2;
    border-radius: 10px;
    background: #ffffff;
    color: var(--ri-pine);
    font: inherit;
    font-size: 13.5px;
    font-weight: 640;
    line-height: 1.25;
    cursor: pointer;
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease,
      transform 0.16s var(--ri-ease),
      box-shadow 0.16s ease;
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button):hover:not(:disabled) {
    background: #f1f6ec;
    border-color: #afc2b5;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px -6px rgba(16, 63, 54, 0.18);
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button):active:not(:disabled) {
    transform: scale(0.985);
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button)[type="submit"],
  .replica-import button.ri-primary {
    background: var(--ri-pine);
    border-color: var(--ri-pine);
    color: #ffffff;
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button)[type="submit"]:hover:not(:disabled),
  .replica-import button.ri-primary:hover:not(:disabled) {
    background: var(--ri-pine-hover);
    border-color: var(--ri-pine-hover);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  .replica-import :is(.ri-actions > button, .ri-primary, .ri-card > button):disabled {
    cursor: default;
    opacity: 0.55;
  }

  .replica-import :focus-visible {
    outline: 3px solid rgba(16, 63, 54, 0.35);
    outline-offset: 2px;
  }

  .replica-import [role="alert"] {
    color: var(--ri-red);
    font-size: 13px;
    font-weight: 560;
  }

  .replica-import [role="status"] {
    color: var(--ri-muted);
    font-size: 13.5px;
  }

  .replica-import .ri-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 4px;
  }

  .replica-import .ri-ready,
  .replica-import .ri-line-heading {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    color: var(--ri-pine);
    font-size: 14px;
  }

  .replica-import .ri-ready [role="status"] {
    flex: 1 1 160px;
    min-width: 0;
  }

  .replica-import .ri-ready .ri-ready-name {
    display: block;
    overflow-wrap: anywhere;
    font-size: 12px;
    color: var(--ri-muted);
  }

  .replica-import .ri-ready .ri-actions {
    margin: 0;
    gap: 8px;
    flex: 1 1 auto;
    justify-content: flex-end;
  }

  .replica-import .ri-sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .replica-import .ri-ready ~ .ri-segments { margin-top: 0; }

  .replica-import .ri-form-col { container-type: inline-size; }
  @container (max-width: 400px) {
    .replica-import .ri-form-footer > button { width: 100%; }
  }

  .replica-import .ri-form-footer {
    padding-top: 16px;
    border-top: 1px solid rgba(16, 63, 54, 0.08);
  }

  .replica-import .ri-protocol-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: 12px;
  }

  .replica-import .ri-mode-note { flex-basis: 100%; margin: 0; }

  .replica-import .ri-protocol-controls > div {
    flex: 1 1 210px;
  }

  .replica-import .ri-progress {
    margin-top: 12px;
    min-width: 0;
  }

  .replica-import .ri-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 12px;
  }

  .replica-import .ri-list li {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
    padding: 12px 14px;
    margin: 0;
    border: 1px solid var(--ri-border);
    border-radius: 13px;
    background: ${replicaTheme.surfaceSoft};
    overflow-wrap: anywhere;
    transition:
      border-color 0.18s ease,
      background-color 0.18s ease,
      transform 0.18s var(--ri-ease),
      box-shadow 0.18s ease;
  }

  .replica-import .ri-list li:hover {
    border-color: var(--ri-border-strong);
    background: #ffffff;
    box-shadow: var(--ri-shadow-hover);
  }

  .replica-import .ri-list-body {
    display: grid;
    gap: 6px;
    min-width: 0;
    flex: 1;
  }

  .replica-import .ri-list a {
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    color: var(--ri-ink);
    font-size: 14.5px;
    font-weight: 660;
    line-height: 1.3;
    text-decoration: none;
  }

  .replica-import .ri-list a:not(.ri-proto-quick)::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 13px;
  }

  .replica-import .ri-list li:hover a {
    color: var(--ri-pine);
  }

  .replica-import .ri-list-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }

  .replica-import .ri-date-pill {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 999px;
    background: #e9f1e5;
    color: var(--ri-pine);
    font-size: 11.5px;
    font-weight: 620;
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-seg-pill {
    display: inline-flex;
    align-items: center;
    color: var(--ri-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-list-arrow {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--ri-muted);
    font-size: 15px;
    font-weight: 600;
    flex-shrink: 0;
    transition: transform 0.18s var(--ri-ease), color 0.18s ease;
  }

  .replica-import .ri-list li:hover .ri-list-arrow {
    transform: translateX(4px);
    color: var(--ri-pine);
  }

  .replica-import .ri-segments {
    list-style: none;
    margin: 12px 0 0;
    padding: 0;
    display: grid;
    gap: 12px;
  }

  .replica-import .ri-segments li {
    padding: 12px 16px;
    margin: 0;
    border: 1px solid var(--ri-border);
    border-radius: 13px;
    background: #fbfcf9;
    overflow-wrap: anywhere;
    transition: border-color 0.16s ease, background-color 0.16s ease;
  }

  .replica-import .ri-segments li:hover {
    border-color: var(--ri-border-strong);
    background: #ffffff;
  }

  .replica-import .ri-segments small {
    display: inline-block;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    color: var(--ri-muted);
    font-variant-numeric: tabular-nums;
  }

  .replica-import .ri-segments p {
    margin: 4px 0 2px;
    color: var(--ri-ink);
    white-space: pre-wrap;
  }

  .replica-import .ri-segments .ri-segment-link {
    justify-self: start;
    justify-content: center;
    min-height: 44px;
    max-width: 100%;
    margin-top: 10px;
    padding: 8px 14px;
    font-size: 13px;
    line-height: 1.4;
    text-decoration: none;
    white-space: normal;
  }

  .replica-import .ri-segment-link svg { display: block; }

  .replica-import blockquote {
    margin: 12px 0;
    padding: 12px 16px;
    border-inline-start: 4px solid var(--ri-pine);
    border-radius: 0 10px 10px 0;
    background: var(--ri-paper);
    color: var(--ri-ink);
    white-space: pre-wrap;
  }

  .replica-import .ri-skeleton-list,
  .replica-import .ri-skeleton-stack {
    display: grid;
    gap: 12px;
  }

  .replica-import .ri-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }

  .replica-import .ri-skel-row {
    height: 58px;
    border-radius: 12px;
  }

  .replica-import .ri-skel-title {
    width: 56%;
    height: 28px;
  }

  .replica-import .ri-skel-sub {
    width: 34%;
    height: 16px;
  }

  @media (max-width: 960px) {
    .replica-import .ri-workspace-grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .replica-import .ri-saved-card {
      position: static;
    }
  }

  @media (max-width: 600px) {
    main.replica-import {
      padding: 16px 12px 32px;
    }
    .replica-import .ri-workspace-grid { gap: 16px; }
    .replica-import .ri-pagehead { margin-bottom: 20px; }
    .replica-import .ri-protocol-controls { display: grid; grid-template-columns: minmax(0, 1fr); }
    .replica-import .ri-card {
      margin-bottom: 16px;
      padding: 16px;
    }
    .replica-import .ri-grid-2 {
      grid-template-columns: minmax(0, 1fr);
    }
    .replica-import input,
    .replica-import textarea {
      font-size: 16px;
    }
    .replica-import .ri-actions {
      flex-direction: column;
      align-items: stretch;
    }
    .replica-import .ri-actions button {
      width: 100%;
      min-height: 42px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .replica-import .ri-sources [role="tablist"]::before { transition: none !important; }
    .replica-import .ri-skeleton,
    .replica-import [role="progressbar"] > * {
      animation: none !important;
    }
    .replica-import *,
    .replica-import *::before,
    .replica-import *::after {
      transition-duration: 0.01ms !important;
    }
  }
`

export const ImportSurface = styled.section`
  width: 100%;
  min-width: 0;
  color: ${({ theme }) => resolveTheme(theme).ink};

  @media (prefers-reduced-motion: no-preference) {
    .ri-list {
      animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
    }
  }

  .ri-filter-bar {
    display: grid;
    gap: 10px;
    margin-bottom: 14px;
  }
  .ri-filter-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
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
  .ri-filter-pill:hover {
    background: #eef4ec;
    color: var(--ri-ink);
  }
  .ri-filter-pill[aria-pressed='true'] {
    background: var(--ri-pine);
    border-color: var(--ri-pine);
    color: #fff;
  }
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
  .ri-member-chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
  }
  .ri-member-chips-label {
    font-size: 12px;
    color: var(--ri-muted);
    margin-right: 2px;
  }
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
  .ri-member-chip:hover {
    background: #eef4ec;
    border-color: #b7cfc3;
  }
  .ri-member-chip[aria-pressed='true'] {
    background: #e3f0e5;
    border-color: var(--ri-pine);
    color: var(--ri-pine);
    font-weight: 600;
  }
  .ri-head-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .ri-inline-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .ri-empty-box {
    display: grid;
    gap: 10px;
    padding: 4px 0;
  }
  .ri-empty-box strong {
    font-size: 15px;
    color: var(--ri-ink);
  }
  .ri-proto-quick {
    position: relative;
    z-index: 2;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--ri-pine);
    text-decoration: none;
  }
  .ri-proto-quick:hover { text-decoration: underline; }
`

export const ImportMainSurface = styled.main`
  width: 100%;
  min-width: 0;
  color: ${({ theme }) => resolveTheme(theme).ink};
`

const ImportCard = styled.section`
  margin-block: 0 20px;
  padding: 24px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  background: ${({ theme }) => resolveTheme(theme).surface};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
  min-width: 0;
`

const ImportFormCard = styled.form`
  margin-block: 0 20px;
  padding: 24px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  background: ${({ theme }) => resolveTheme(theme).surface};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
  min-width: 0;

  @media (prefers-reduced-motion: no-preference) {
    .ri-sources [role="tabpanel"] {
      animation: ${viewEnterKeyframes} ${({ theme }) => resolveTheme(theme).motion.enter} ${({ theme }) => resolveTheme(theme).motion.switchEase};
    }
  }
`

const ImportSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
`

const meetingHref = (id: string) => routeHref(`/meetings/${encodeURIComponent(id)}`)
const segmentHref = (id: string, segmentId: string) =>
  routeHref(`/sources/${encodeURIComponent(id)}/segments/${encodeURIComponent(segmentId)}`)

const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]

const TIME_ZONE_LABELS: Record<string, string> = {
  'Europe/Moscow': 'Москва',
  'Europe/Kaliningrad': 'Калининград',
  'Europe/Samara': 'Самара',
  'Europe/Volgograd': 'Волгоград',
  'Europe/Saratov': 'Саратов',
  'Europe/Minsk': 'Минск',
  'Asia/Yekaterinburg': 'Екатеринбург',
  'Asia/Omsk': 'Омск',
  'Asia/Novosibirsk': 'Новосибирск',
  'Asia/Krasnoyarsk': 'Красноярск',
  'Asia/Irkutsk': 'Иркутск',
  'Asia/Yakutsk': 'Якутск',
  'Asia/Vladivostok': 'Владивосток',
  'Asia/Magadan': 'Магадан',
  'Asia/Kamchatka': 'Камчатка',
  'Asia/Almaty': 'Алматы',
  'Asia/Tbilisi': 'Тбилиси',
  'Asia/Yerevan': 'Ереван',
  'Asia/Dubai': 'Дубай',
  'Europe/London': 'Лондон',
  'Europe/Berlin': 'Берлин',
  'Etc/UTC': 'UTC',
  UTC: 'UTC',
}

function formatTimeZone(value: string) {
  return TIME_ZONE_LABELS[value] ?? value
}

function formatMeetingDate(value?: string | null) {
  if (!value) return 'Дата не указана'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (!match) return value
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return value
  return `${day} ${RU_MONTHS[month - 1]} ${year}`
}

function pluralizeRu(count: number, one: string, few: string, many: string) {
  const abs = Math.abs(count) % 100
  const mod10 = abs % 10
  if (abs > 10 && abs < 20) return `${count} ${many}`
  if (mod10 === 1) return `${count} ${one}`
  if (mod10 >= 2 && mod10 <= 4) return `${count} ${few}`
  return `${count} ${many}`
}

function message(error: unknown) {
  return error instanceof DOMException && error.name === 'QuotaExceededError'
    ? 'В хранилище браузера закончилось место. Введённые данные можно скопировать из формы.'
    : error instanceof Error ? error.message : 'Операцию завершить не удалось.'
}

export function participantNames(input: string) {
  const seen = new Set<string>()
  const names: string[] = []
  for (const part of input.split(/[,\n]+/)) {
    const trimmed = part.trim()
    const key = trimmed.toLocaleLowerCase('ru')
    if (trimmed && !seen.has(key)) {
      seen.add(key)
      names.push(trimmed)
    }
  }
  return names
}

function todayInZone(timeZone = 'Europe/Moscow') {
  try {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())
    const part = (type: 'year' | 'month' | 'day') => parts.find((value) => value.type === type)?.value
    return `${part('year')}-${part('month')}-${part('day')}`
  } catch {
    const now = new Date()
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
  }
}

function toggleParticipantInList(current: string, name: string): string {
  const existing = participantNames(current)
  const key = name.trim().toLocaleLowerCase('ru')
  const has = existing.some(item => item.toLocaleLowerCase('ru') === key)
  const next = has
    ? existing.filter(item => item.toLocaleLowerCase('ru') !== key)
    : [...existing, name.trim()]
  return next.join(', ')
}

function useTeamMemberNames(enabled: boolean): string[] {
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    if (!enabled || typeof apiJson !== 'function') return
    let active = true
    void apiJson<{ members?: { name?: string }[] }>('/team/members')
      .then(data => {
        if (!active || !Array.isArray(data?.members)) return
        const next = data.members
          .map(m => (typeof m?.name === 'string' ? m.name.trim() : ''))
          .filter(Boolean)
        setNames(next)
      })
      .catch(() => {})
    return () => { active = false }
  }, [enabled])
  return names
}

function TeamParticipantChips({
  teamMembers,
  value,
  disabled,
  onChange,
}: {
  teamMembers: readonly string[]
  value: string
  disabled?: boolean
  onChange: (next: string) => void
}) {
  if (!teamMembers.length) return null
  const selected = new Set(participantNames(value).map(n => n.toLocaleLowerCase('ru')))
  return (
    <div className="ri-member-chips" role="group" aria-label="Участники команды">
      <span className="ri-member-chips-label">Команда:</span>
      {teamMembers.map(name => {
        const active = selected.has(name.toLocaleLowerCase('ru'))
        return (
          <ButtonBase
            key={name}
            type="button"
            className="ri-member-chip"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(toggleParticipantInList(value, name))}
          >
            {active ? `✓ ${name}` : `+ ${name}`}
          </ButtonBase>
        )
      })}
    </div>
  )
}

function meetingStatusBadge(meeting: MeetingSummary): { kind: 'ready' | 'draft' | 'published' | 'archived'; label: string } {
  if (meeting.archived) return { kind: 'archived', label: 'В архиве' }
  const run = meeting.latestRun
  if (!run) return { kind: 'ready', label: 'Готова к разбору' }
  if (run.actionCount > 0 && run.publishedCount >= run.actionCount) {
    return { kind: 'published', label: `Опубликовано (${run.publishedCount})` }
  }
  return { kind: 'draft', label: `Черновик протокола (${run.publishedCount}/${run.actionCount})` }
}

function spaClick(path: string, navigate?: (path: string) => void) {
  if (!navigate) return undefined
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(path)
  }
}

function MeetingList({
  meetings,
  audioJobs,
  filter,
  query,
  canInvite,
  navigate,
  onOpenAudioJob,
  onCancelAudioJob,
}: {
  meetings: MeetingSummary[] | null
  audioJobs: audioApi.JobSummary[]
  filter: MeetingStatusFilter
  query: string
  canInvite?: boolean
  navigate?: (path: string) => void
  onOpenAudioJob?: (jobId: string) => void
  onCancelAudioJob?: (jobId: string) => void
}) {
  if (!meetings) {
    return (
      <div role="status" className="ri-skeleton-list" aria-busy="true">
        <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
        <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
        <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
        <span className="ri-sr-only">Загрузка встреч…</span>
      </div>
    )
  }
  const normalizedQuery = query.trim().toLocaleLowerCase('ru')
  const visible = meetings.filter(meeting => {
    const status = meetingStatusBadge(meeting).kind
    if (filter === 'archived') {
      if (!meeting.archived) return false
    } else {
      if (meeting.archived) return false
      if (filter !== 'all' && status !== filter) return false
    }
    if (normalizedQuery && !meeting.title.toLocaleLowerCase('ru').includes(normalizedQuery)) {
      return false
    }
    return true
  })

  const showAudioDrafts = filter !== 'archived' && audioJobs.length > 0

  if (!meetings.length && !audioJobs.length) {
    return (
      <div className="ri-empty-box">
        <strong>Пока нет сохранённых встреч.</strong>
        <p className="ri-muted">
          Добавьте первую встречу: вставьте расшифровку, загрузите TXT/JSON или запишите аудио слева. После сохранения встреча появится здесь.
        </p>
        {canInvite && navigate && (
          <div>
            <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/team')}>
              Пригласить коллег
            </Button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      {showAudioDrafts && (
        <div className="ri-audio-drafts" aria-label="Фоновое распознавание аудио">
          {audioJobs.map(job => {
            const label = job.fileName || 'Аудиозапись'
            const statusKind = job.status === 'failed' ? 'failed' : job.status === 'done' ? 'ready' : 'transcribing'
            const statusText = job.status === 'done'
              ? `Готова к проверке${job.segmentCount ? ` · ${pluralizeRu(job.segmentCount, 'реплика', 'реплики', 'реплик')}` : ''}`
              : job.status === 'failed'
                ? 'Ошибка распознавания'
                : job.status === 'processing'
                  ? `Распознаётся… ${job.progress}%`
                  : 'В очереди на распознавание…'
            return (
              <div key={job.jobId} className="ri-audio-draft-row">
                <div className="ri-audio-draft-head">
                  <strong>{label}</strong>
                  <span className="ri-status-badge" data-status={statusKind}>{statusText}</span>
                </div>
                {(job.status === 'queued' || job.status === 'processing') && (
                  <ProgressBar
                    height={8}
                    tone="pine"
                    label={statusText}
                    value={job.status === 'processing' ? job.progress : undefined}
                  />
                )}
                <div className="ri-inline-actions">
                  {job.status !== 'failed' && onOpenAudioJob && (
                    <Button type="button" variant="secondary" size="sm" onClick={() => onOpenAudioJob(job.jobId)}>
                      {job.status === 'done' ? 'Проверить спикеров' : 'Открыть черновик'}
                    </Button>
                  )}
                  {onCancelAudioJob && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => onCancelAudioJob(job.jobId)}>
                      {job.status === 'failed' ? 'Убрать' : 'Отменить'}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {!visible.length ? (
        <p className="ri-muted">
          {filter === 'archived'
            ? 'В архиве пока нет встреч.'
            : normalizedQuery
              ? 'По вашему запросу встреч не найдено.'
              : 'Нет встреч с выбранным статусом.'}
        </p>
      ) : (
        <ul className="ri-list">{visible.map((meeting) => {
          const path = `/meetings/${encodeURIComponent(meeting.id)}`
          const badge = meetingStatusBadge(meeting)
          const runPath = meeting.latestRun ? `/protocols/${encodeURIComponent(meeting.latestRun.runId)}` : null
          return (
            <li key={meeting.id}>
              <div className="ri-list-body">
                <a href={meetingHref(meeting.id)} onClick={spaClick(path, navigate)}>{meeting.title}</a>
                <div className="ri-list-meta">
                  <span className="ri-date-pill">{formatMeetingDate(meeting.meetingDate)}</span>
                  <span className="ri-seg-pill">{pluralizeRu(meeting.segmentCount, 'реплика', 'реплики', 'реплик')}</span>
                  <span className="ri-status-badge" data-status={badge.kind}>{badge.label}</span>
                  {runPath && !meeting.archived && (
                    <a className="ri-proto-quick" href={routeHref(runPath)} onClick={spaClick(runPath, navigate)}>
                      К протоколу →
                    </a>
                  )}
                </div>
              </div>
              <span className="ri-list-arrow" aria-hidden="true">→</span>
            </li>
          )
        })}</ul>
      )}
    </>
  )
}

function segmentTime(transcript: ParsedTranscript, segment: ParsedTranscript['segments'][number]) {
  const { startMs, endMs } = segment
  if (startMs === null) return ''
  return transcript.timingOrigin === 'audio-start'
    ? `${timecode(startMs)}–${timecode(endMs ?? startMs)}`
    : `${startMs / 1000}–${(endMs ?? startMs) / 1000} с`
}

function SegmentPreview({ transcript, meetingId, navigate }: { transcript: ParsedTranscript; meetingId?: string; navigate?: (path: string) => void }) {
  const [offset, setOffset] = useState(0)
  const count = transcript.segments.length
  return <>
    <p className="ri-muted">Реплики {offset + 1}–{Math.min(count, offset + 50)} из {count}.</p>
    <ol className="ri-segments" start={offset + 1}>{transcript.segments.slice(offset, offset + 50).map((segment) => {
      const segPath = meetingId ? `/sources/${encodeURIComponent(meetingId)}/segments/${encodeURIComponent(segment.id)}` : ''
      return (
        <li key={segment.id}>
          {segment.startMs !== null && <small>{segmentTime(transcript, segment)}</small>}
          <p>{transcript.sourceKind === 'asr-json' && segment.speakerId && <strong>{segment.speakerId}: </strong>}{segment.rawText}</p>
          {meetingId && (
            <ActionPill
              className="ri-segment-link"
              href={segmentHref(meetingId, segment.id)}
              onClick={spaClick(segPath, navigate)}
              leading={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 5h7v7c0 3-2 5-6 7M3 5v7h7M14 5h7v7c0 3-2 5-6 7M14 5v7h7" />
                </svg>
              }
            >
              Открыть реплику {segment.ordinal + 1}
            </ActionPill>
          )}
        </li>
      )
    })}</ol>
    {meetingId && count > 50 && <nav className="ri-actions" aria-label="Страницы расшифровки">
      <Button variant="secondary" type="button" disabled={offset === 0} onClick={() => setOffset(offset - 50)}>Предыдущие 50</Button>
      <Button variant="secondary" type="button" disabled={offset + 50 >= count} onClick={() => setOffset(offset + 50)}>Следующие 50</Button>
    </nav>}
  </>
}

type RunProgressState = {
  event: RunProgressEvent
  completed: number
}

function runProgressLabel(event?: RunProgressEvent): string {
  if (!event) return 'Подготавливаем протокол…'
  switch (event.stage) {
    case 'plan':
      return event.chunks > 1 ? `Подготовлено фрагментов: ${event.chunks}…` : 'Подготавливаем расшифровку…'
    case 'chunk_start':
      return event.total === 1
        ? 'Ищем поручения, решения и вопросы…'
        : `Разбираем фрагмент ${event.chunk} из ${event.total}…`
    case 'chunk_repair':
      return event.total === 1
        ? 'Уточняем привязку цитат…'
        : `Уточняем привязку цитат (фрагмент ${event.chunk} из ${event.total})…`
    case 'chunk_done':
      return event.total === 1
        ? 'Фрагмент обработан…'
        : `Готово фрагментов: ${event.completed} из ${event.total}…`
    case 'finalize':
      return 'Сверяем поручения с доской команды…'
    case 'manual':
      return 'Подготавливаем черновик протокола…'
  }
}

function runProgressPercent(progress: RunProgressState | null): number | undefined {
  if (!progress) return undefined
  const { event, completed } = progress
  switch (event.stage) {
    case 'plan':
      return 15
    case 'chunk_start':
    case 'chunk_repair':
    case 'chunk_done':
      return event.total > 0 ? Math.round(20 + (65 * Math.min(completed, event.total)) / event.total) : 20
    case 'finalize':
    case 'manual':
      return 90
  }
}

function SavedMeetingView({
  meeting: initial,
  access,
  navigate,
  aiParse,
  teamMode,
  teamMembers,
  initialError,
  onUpdated,
  onDeleted,
  onRunCreated,
}: {
  aiParse: boolean
  teamMode?: boolean
  meeting: SavedMeeting
  access: MeetingAccess
  navigate?: (path: string) => void
  teamMembers: readonly string[]
  initialError?: { text: string; planLimit?: boolean }
  onUpdated?: (meeting: SavedMeeting) => void
  onDeleted?: (meetingId: string) => void
  onRunCreated?: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [editingMeta, setEditingMeta] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const rosterRequest = useRef<{ input: string; id: string }>()
  const [meeting, setMeeting] = useState(initial)
  const [metaTitle, setMetaTitle] = useState(initial.title)
  const [metaDate, setMetaDate] = useState(initial.meetingDate)
  const [metaZone, setMetaZone] = useState(initial.timeZone)
  const [participantInput, setParticipantInput] = useState(initial.participants.join(', '))
  const [mode, setMode] = useState<'manual' | 'live'>(aiParse ? 'live' : 'manual')
  const limit = useMemo(() => protocolLimit(meeting.transcript.segments), [meeting.transcript])
  const [protocol, setProtocol] = useState<string | undefined>(() =>
    initial.latestRun && access === sharedMeetings
      ? '/protocols/' + encodeURIComponent(initial.latestRun.runId)
      : undefined,
  )
  useEffect(() => {
    setMeeting(initial)
    if (initial.latestRun && access === sharedMeetings) {
      setProtocol('/protocols/' + encodeURIComponent(initial.latestRun.runId))
    }
  }, [initial, access])
  const [error, setError] = useState(() => initialError?.text ?? '')
  const [planLimitError, setPlanLimitError] = useState(() => Boolean(initialError?.planLimit))
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<RunProgressState | null>(null)
  const metaZones = useMemo(() => {
    const opts = meetingZoneCache.get(metaDate) ?? loadMeetingZoneOptions(metaDate)
    return opts.some(option => option.value === metaZone)
      ? opts
      : [quickMeetingZoneOption(metaZone, metaDate), ...opts]
  }, [metaDate, metaZone])

  async function saveMetadata(event: FormEvent) {
    event.preventDefault()
    if (busy || !access.patchMetadata) return
    const nextTitle = metaTitle.trim()
    if (!nextTitle) { setError('Укажите название встречи.'); return }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(metaDate)) { setError('Укажите дату встречи.'); return }
    setBusy(true)
    setError('')
    try {
      const updated = await access.patchMetadata(meeting.id, {
        title: nextTitle,
        meetingDate: metaDate,
        timeZone: metaZone,
        participants: participantNames(participantInput),
      })
      setMeeting(updated)
      setParticipantInput(updated.participants.join(', '))
      setEditingMeta(false)
      onUpdated?.(updated)
    } catch (issue) {
      setError(message(issue))
    } finally {
      setBusy(false)
    }
  }

  async function toggleArchive() {
    if (busy || !access.patchMetadata) return
    setBusy(true)
    setError('')
    try {
      const updated = await access.patchMetadata(meeting.id, { archived: !meeting.archived })
      setMeeting(updated)
      onUpdated?.(updated)
    } catch (issue) {
      setError(message(issue))
    } finally {
      setBusy(false)
    }
  }

  async function removeMeeting() {
    if (busy || !access.remove) return
    setBusy(true)
    setError('')
    try {
      await access.remove(meeting.id)
      setConfirmDelete(false)
      onDeleted?.(meeting.id)
      if (navigate) navigate('/meetings')
      else location.assign(routeHref('/meetings'))
    } catch (issue) {
      setConfirmDelete(false)
      setError(message(issue))
    } finally {
      setBusy(false)
    }
  }

  async function send() {
    if (limit) return
    if (sandbox) { setError('Автоматический разбор доступен в общем пространстве команды.'); return }
    if (busy) return
    setBusy(true)
    setError('')
    setPlanLimitError(false)
    setProtocol(undefined)
    setProgress(null)
    const onProgress = mode === 'live'
      ? (event: RunProgressEvent) => {
          setProgress((prev) => ({
            event,
            completed: event.stage === 'chunk_done'
              ? Math.max(prev?.completed ?? 0, event.completed)
              : (prev?.completed ?? 0),
          }))
        }
      : undefined
    try {
      const href = await protocolHref(
        meeting,
        mode,
        access === sharedMeetings,
        import.meta.env.VITE_PROTOCOL_URL,
        undefined,
        onProgress,
      )
      setProtocol(href)
      onRunCreated?.()
    } catch (issue) {
      setError(message(issue))
      setPlanLimitError(isPlanLimitError(issue))
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }
  async function saveParticipants(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const participants = participantNames(participantInput)
    if (!participants.length) { setError('Укажите хотя бы одного участника.'); return }
    setBusy(true)
    setError('')
    setProtocol(undefined)
    setProgress(null)
    try {
      if (access.patchMetadata) {
        const updated = await access.patchMetadata(meeting.id, { participants })
        setMeeting(updated)
        onUpdated?.(updated)
        return
      }
      const { title, meetingDate, timeZone, transcript: previous, id } = meeting
      const transcript = previous.sourceKind === 'glossa-json' || previous.sourceKind === 'asr-json' ? previous : {
        ...parseText(previous.original, { participants }), sourceKind: previous.sourceKind,
      }
      const input = { title, meetingDate, timeZone, participants, transcript }
      const key = JSON.stringify([meeting.revision, participants])
      if (rosterRequest.current?.input !== key) rosterRequest.current = { input: key, id: crypto.randomUUID() }
      const updated = await access.save(input, rosterRequest.current.id, id, meeting.revision)
      setMeeting(updated)
      onUpdated?.(updated)
    } catch (issue) { setError(message(issue)) }
    finally { setBusy(false) }
  }
  if (editing) return <>
    <header className="ri-pagehead">
      <p className="ri-eyebrow">Реплика / Импорт</p>
      <h1>Новая редакция расшифровки</h1>
      <p className="ri-muted">Прежние ссылки на реплики сохранятся.</p>
    </header>
    <MeetingForm
      access={access}
      aiParse={aiParse}
      teamMembers={teamMembers}
      previous={meeting}
      onCancel={() => setEditing(false)}
      onSaved={(saved) => {
        setMeeting(saved)
        setMetaTitle(saved.title)
        setMetaDate(saved.meetingDate)
        setMetaZone(saved.timeZone)
        onUpdated?.(saved)
        setParticipantInput(saved.participants.join(', '))
        setProtocol(saved.latestRun && access === sharedMeetings ? '/protocols/' + encodeURIComponent(saved.latestRun.runId) : undefined)
        setError('')
        setEditing(false)
      }}
    />
  </>

  const canDeleteDraft = Boolean(access.remove && (!meeting.latestRun || meeting.latestRun.publishedCount === 0))

  return <>
    <p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p>
    <header className="ri-pagehead">
      <div className="ri-head-actions">
        <div>
          <h1>{meeting.title}</h1>
          <p className="ri-muted">
            {formatMeetingDate(meeting.meetingDate)} · {formatTimeZone(meeting.timeZone)}
            {meeting.participants.length > 0 && ` · ${meeting.participants.join(', ')}`}
            {meeting.archived && ' · В архиве'}
          </p>
        </div>
        {(meeting.agendaId && navigate) || (!sandbox && access.patchMetadata) ? (
          <div className="ri-inline-actions">
            {meeting.agendaId && navigate && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => navigate('/agendas/' + encodeURIComponent(meeting.agendaId!))}
              >
                Открыть повестку ↗
              </Button>
            )}
            {!sandbox && access.patchMetadata && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    setMetaTitle(meeting.title)
                    setMetaDate(meeting.meetingDate)
                    setMetaZone(meeting.timeZone)
                    setParticipantInput(meeting.participants.join(', '))
                    setError('')
                    setPlanLimitError(false)
                    setEditingMeta(v => !v)
                  }}
                >
                  {editingMeta ? 'Скрыть метаданные' : 'Редактировать метаданные'}
                </Button>
                <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void toggleArchive()}>
                  {meeting.archived ? 'Восстановить из архива' : 'В архив'}
                </Button>
                {canDeleteDraft && (
                  <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => setConfirmDelete(true)}>
                    Удалить черновик
                  </Button>
                )}
              </>
            )}
          </div>
        ) : null}
      </div>
    </header>
    {editingMeta && access.patchMetadata && (
      <ImportCard className="ri-card" aria-label="Метаданные встречи">
        <h2>Метаданные встречи</h2>
        <p className="ri-muted">Название, дата и участники обновляются без пересоздания ревизии расшифровки — ссылки на цитаты сохраняются.</p>
        <form noValidate className="ri-stack" onSubmit={saveMetadata}>
          <TextField
            label="Название"
            required
            maxLength={200}
            disabled={busy}
            value={metaTitle}
            onValueChange={setMetaTitle}
          />
          <div className="ri-grid-2">
            <DatePicker
              label="Дата встречи"
              required
              clearable={false}
              disabled={busy}
              today={todayInZone(metaZone)}
              value={metaDate}
              onChange={(value) => { if (value) setMetaDate(value) }}
            />
            <Combobox
              label="Часовой пояс"
              required
              disabled={busy}
              options={metaZones}
              maxResults={metaZones.length}
              value={metaZone}
              onChange={setMetaZone}
            />
          </div>
          <div>
            <TextField
              label="Участники для протокола"
              disabled={busy}
              value={participantInput}
              onValueChange={setParticipantInput}
            />
            <TeamParticipantChips
              teamMembers={teamMembers}
              value={participantInput}
              disabled={busy}
              onChange={setParticipantInput}
            />
          </div>
          <div className="ri-actions">
            <Button type="submit" loading={busy}>Сохранить метаданные</Button>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setEditingMeta(false)}>Отмена</Button>
          </div>
        </form>
      </ImportCard>
    )}
    <ImportCard className="ri-card" aria-label="Протокол">
      <h2>Протокол встречи</h2>
      {meeting.latestRun && protocol && (
        <p className="ri-muted">
          {meeting.latestRun.actionCount > 0 && meeting.latestRun.publishedCount >= meeting.latestRun.actionCount
            ? `Протокол опубликован: ${meeting.latestRun.publishedCount} из ${meeting.latestRun.actionCount} поручений на доске.`
            : `Сохранённый черновик протокола: опубликовано ${meeting.latestRun.publishedCount} из ${meeting.latestRun.actionCount}.`}
        </p>
      )}
      {!sandbox && limit && <p role="alert">{limit} Создайте новую редакцию с частью текста. Оригинал сохранится.</p>}
      {sandbox ? <p><a href={SERVER_WORKSPACE + '/meetings'} target="_blank" rel="noreferrer">Перейти в общее пространство</a></p> : meeting.participants.length > 0 ? <div className="ri-protocol-controls">
        <Select<'live' | 'manual'>
          label="Способ разбора" disabled={busy} value={mode}
          options={[...(aiParse ? [{ value: 'live' as const, label: 'Авторазбор' }] : []), { value: 'manual', label: 'По репликам' }]}
          onChange={(value) => { setMode(value); setError(''); setProgress(null) }}
        />
        <Button type="button" className="ri-primary" disabled={busy || Boolean(limit)} onClick={send}>Подготовить черновик протокола</Button>
        <p className="ri-muted ri-mode-note">{mode === 'live'
          ? 'GigaChat получит расшифровку и найдёт поручения, решения и вопросы.'
          : 'По одной карточке на реплику. Исполнителей и сроки вы укажете сами.'}</p>
      </div> : <form noValidate className="ri-stack" onSubmit={saveParticipants}>
        <p className="ri-muted">Добавьте участников, чтобы подготовить протокол.</p>
        <div>
          <TextField label="Участники для протокола" required disabled={busy} value={participantInput} onChange={(event) => setParticipantInput(event.currentTarget.value)} />
          <TeamParticipantChips
            teamMembers={teamMembers}
            value={participantInput}
            disabled={busy}
            onChange={setParticipantInput}
          />
        </div>
        <div className="ri-actions"><Button type="submit" disabled={busy}>Сохранить участников</Button></div>
      </form>}
      {busy && mode === 'live' && (
        <div role="status" className="ri-progress">
          <ProgressBar
            height={14}
            tone="pine"
            label={runProgressLabel(progress?.event)}
            value={runProgressPercent(progress)}
          />
        </div>
      )}
      {busy && mode !== 'live' && <p role="status">Подготавливаем протокол…</p>}
      {error && (
        planLimitError && teamMode && navigate ? (
          <div role="alert" className="ri-plan-alert">
            <span>{error}</span>
            <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/team')}>
              Настроить тариф
            </Button>
          </div>
        ) : (
          <p role="alert">{error}</p>
        )
      )}
      {protocol && (
        <p className="ri-protocol-link">
          <a
            href={protocol.startsWith('/') ? routeHref(protocol) : protocol}
            onClick={
              navigate && protocol.startsWith('/')
                ? spaClick(protocol, navigate)
                : undefined
            }
          >
            Открыть протокол
          </a>
        </p>
      )}
    </ImportCard>
    <ImportCard className="ri-card">
      <div className="ri-card-head">
        <h2>Расшифровка</h2>
        <Button variant="secondary" type="button" disabled={busy} onClick={() => setEditing(true)}>Новая редакция расшифровки</Button>
      </div>
      <SegmentPreview key={meeting.sourceRevisionId} transcript={meeting.transcript} meetingId={meeting.id} navigate={navigate} />
    </ImportCard>
    {confirmDelete && (
      <ConfirmDialog
        open
        onClose={() => setConfirmDelete(false)}
        title={`Удалить черновик «${meeting.title}»?`}
        description="Расшифровка и неопубликованные черновики протокола будут удалены без возможности восстановления."
        confirmLabel="Удалить"
        disabled={busy}
        onConfirm={() => void removeMeeting()}
      />
    )}
  </>
}

const meetingZoneCache = new Map<string, ComboboxOption[]>()

function quickMeetingZoneOption(tz: string, meetingDate: string): ComboboxOption {
  const offset = timeZoneOffsetMinutes(tz, new Date(meetingDate + 'T12:00:00Z'))
  const off = formatUtcOffset(offset)
  const display = tz === 'Europe/Moscow' ? 'Москва' : tz.replace(/_/g, ' ')
  return {
    value: tz,
    label: `${display} (${off})`,
    keywords: [off, off.replace('−', '-'), tz.split('/').pop() ?? tz],
  }
}

function loadMeetingZoneOptions(meetingDate: string): ComboboxOption[] {
  const cached = meetingZoneCache.get(meetingDate)
  if (cached) return cached
  const options = getTimeZoneOptions(new Date(meetingDate + 'T12:00:00Z')).map(option =>
    option.value === 'Europe/Moscow' ? { ...option, label: option.label.replace('Europe/Moscow', 'Москва') } : option,
  )
  meetingZoneCache.set(meetingDate, options)
  return options
}

function MeetingForm({
  initialSource,
  draft,
  aiParse = true,
  teamMembers,
  prefill,
  resumeJobId,
  onResumeCleared,
  onAudioJobChange,
  onImported,
  onSaved,
  onAnalyzed,
  access,
  previous,
  navigate,
  onCancel,
}: {
  draft?: MeetingDraft
  aiParse?: boolean
  teamMembers: readonly string[]
  prefill?: MeetingPrefill
  resumeJobId?: string
  onResumeCleared?: () => void
  onAudioJobChange?: () => void
  initialSource?: ImportRoute['initialSource']
  onImported?: (id: string) => void
  onSaved: (meeting: SavedMeeting, analyzeError?: { text: string; planLimit: boolean }) => void
  onAnalyzed?: (meeting: SavedMeeting, protocolPath: string) => void
  access: MeetingAccess
  previous?: SavedMeeting
  navigate?: (path: string) => void
  onCancel?: () => void
}) {
  const [timeZone, setTimeZone] = useState(previous?.timeZone ?? draft?.current?.timeZone ?? 'Europe/Moscow')
  const [dateTouched, setDateTouched] = useState(Boolean(previous?.meetingDate || prefill?.meetingDate || draft?.current?.meetingDate))
  const [title, setTitle] = useState(previous?.title ?? prefill?.title ?? draft?.current?.title ?? '')
  const [meetingDate, setMeetingDate] = useState(() => previous?.meetingDate ?? prefill?.meetingDate ?? draft?.current?.meetingDate ?? todayInZone(timeZone))
  const [zonesReadyDate, setZonesReadyDate] = useState<string | null>(() =>
    meetingZoneCache.has(meetingDate) ? meetingDate : null,
  )
  const hydrateZones = useCallback(() => {
    if (meetingZoneCache.has(meetingDate)) {
      if (zonesReadyDate !== meetingDate) setZonesReadyDate(meetingDate)
      return
    }
    loadMeetingZoneOptions(meetingDate)
    setZonesReadyDate(meetingDate)
  }, [meetingDate, zonesReadyDate])
  useEffect(() => {
    if (meetingZoneCache.has(meetingDate)) return
    let cancelled = false
    const warm = () => {
      if (cancelled) return
      loadMeetingZoneOptions(meetingDate)
      setZonesReadyDate(meetingDate)
    }
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(warm, { timeout: 600 })
      return () => {
        cancelled = true
        win.cancelIdleCallback?.(id)
      }
    }
    const timer = setTimeout(warm, 320)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [meetingDate])
  const zones = useMemo(() => {
    const options =
      zonesReadyDate === meetingDate && meetingZoneCache.has(meetingDate)
        ? meetingZoneCache.get(meetingDate)!
        : [quickMeetingZoneOption(timeZone, meetingDate)]
    return options.some(option => option.value === timeZone)
      ? options
      : [quickMeetingZoneOption(timeZone, meetingDate), ...options]
  }, [meetingDate, timeZone, zonesReadyDate])
  const [participants, setParticipants] = useState(previous?.participants.join(', ') ?? prefill?.participants ?? draft?.current?.participants ?? '')
  const [text, setText] = useState(() => {
    const transcript = previous?.transcript
    if (transcript && (transcript.sourceKind === 'text' || transcript.sourceKind === 'txt')) return transcript.original
    return draft?.current?.text ?? ''
  })
  useEffect(() => {
    if (draft) draft.current = { title, meetingDate, timeZone, participants, text }
  }, [draft, title, meetingDate, timeZone, participants, text])
  const [file, setFile] = useState<File>()
  const [audioActive, setAudioActive] = useState(false)
  const hasAudioImport = Boolean(onImported)
  const [source, setSource] = useState<'text' | 'file' | 'audio'>(hasAudioImport && (initialSource || resumeJobId) ? 'audio' : 'text')
  useEffect(() => {
    if (hasAudioImport && (initialSource || resumeJobId)) setSource('audio')
  }, [hasAudioImport, initialSource, resumeJobId])
  const [preview, setPreview] = useState<ParsedTranscript>()
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [analyzingProgress, setAnalyzingProgress] = useState<RunProgressState | null>(null)
  const mounted = useRef(false)
  useLayoutEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const lock = useRef(false)
  const request = useRef<{ body: string; id: string }>()

  function update(field: Field) {
    setErrors((previous) => ({ ...previous, [field]: undefined }))
    setError('')
    setPreview(undefined)
  }

  async function prepare(save: boolean, analyzeAfter = false) {
    if (lock.current) return
    const submittedDraft = draft?.current
    lock.current = true
    setBusy(true)
    setError('')
    setAnalyzingProgress(null)
    try {
      const problems: Errors = {}
      if (save && !title.trim()) problems.title = 'Укажите название встречи.'
      if (save && !/^\d{4}-\d{2}-\d{2}$/.test(meetingDate)) problems.meetingDate = 'Укажите дату встречи.'
      try { new Intl.DateTimeFormat('ru', { timeZone: timeZone.trim() }).format() }
      catch { problems.timeZone = 'Укажите часовой пояс, например Europe/Moscow.' }
      const people = participantNames(participants)
      if (analyzeAfter && !people.length) {
        setError('Укажите хотя бы одного участника для разбора протокола или нажмите «Сохранить встречу».')
        return
      }
      let transcript: ParsedTranscript | undefined
      try {
        if (source === 'file' && !file) throw new Error('Выберите файл расшифровки (TXT или JSON).')
        transcript = source === 'file' && file
          ? await readTranscriptFile(file, { participants: people })
          : parseText(text, { participants: people })
      } catch (issue) { problems.transcript = message(issue) }
      setErrors(problems)
      setPreview(transcript)
      if (!save || !transcript || Object.keys(problems).length) return
      const input = {
        title: title.trim(),
        meetingDate,
        timeZone: timeZone.trim(),
        participants: people,
        ...(prefill?.agendaId ? { agendaId: prefill.agendaId } : {}),
        transcript,
      }
      const body = JSON.stringify([input.title, meetingDate, input.timeZone, people, transcript.sourceKind, transcript.original])
      if (request.current?.body !== body) request.current = { body, id: crypto.randomUUID() }
      const meeting = await access.save(input, request.current.id, previous?.id, previous?.revision)
      if (draft && draft.current === submittedDraft) draft.current = undefined
      if (analyzeAfter && onAnalyzed && !sandbox) {
        const mode: 'live' | 'manual' = aiParse ? 'live' : 'manual'
        const onProgress = mode === 'live'
          ? (event: RunProgressEvent) => {
              setAnalyzingProgress((prev) => ({
                event,
                completed: event.stage === 'chunk_done'
                  ? Math.max(prev?.completed ?? 0, event.completed)
                  : (prev?.completed ?? 0),
              }))
            }
          : undefined
        try {
          const href = await protocolHref(
            meeting,
            mode,
            access === sharedMeetings,
            import.meta.env.VITE_PROTOCOL_URL,
            undefined,
            onProgress,
          )
          if (mounted.current) onAnalyzed(meeting, href)
          return
        } catch (analyzeIssue) {
          // Meeting is already saved; open it if auto-analysis failed so work is never lost.
          if (mounted.current) {
            const detail = message(analyzeIssue)
            const planLimit = isPlanLimitError(analyzeIssue)
            setError(detail)
            onSaved(meeting, { text: detail, planLimit })
          }
          return
        }
      }
      if (mounted.current) onSaved(meeting)
    } catch (issue) { setError(message(issue)) }
    finally { lock.current = false; setBusy(false); setAnalyzingProgress(null) }
  }

  const previewLimit = useMemo(() => preview && protocolLimit(preview.segments), [preview])

  function submit(event: FormEvent) { event.preventDefault(); if (source !== 'audio') void prepare(true, false) }
  const audioMode = source === 'audio'
  const canSaveAndAnalyze = !previous && Boolean(onAnalyzed) && !sandbox && access === sharedMeetings
  const titleField = (
    <TextField label="Название" maxLength={200} required={audioMode} placeholder="Например, Еженедельная планёрка"
      hint={audioMode ? undefined : 'Обязательно для сохранения встречи.'}
      value={title} error={errors.title} onValueChange={value => { setTitle(value); update('title') }} />
  )
  const participantsField = (
    <div>
      <TextField label="Участники для протокола" value={participants} placeholder="Анна, Олег"
        hint={audioMode ? 'Имена через запятую' : 'Введите имена через запятую или выберите коллег ниже.'}
        onValueChange={value => { setParticipants(value); update('transcript') }} />
      <TeamParticipantChips
        teamMembers={teamMembers}
        value={participants}
        disabled={busy}
        onChange={next => { setParticipants(next); update('transcript') }}
      />
    </div>
  )
  const details = (
    <div className="ri-stack ri-details">
      {audioMode ? <div className="ri-grid-2">{titleField}{participantsField}</div> : titleField}
      <div className="ri-grid-2" onFocusCapture={hydrateZones} onPointerDownCapture={hydrateZones}>
        <DatePicker label="Дата встречи" required clearable={false} disabled={busy}
          today={todayInZone(timeZone)}
          value={meetingDate} error={errors.meetingDate}
          onChange={(value) => { if (value) { setDateTouched(true); setMeetingDate(value); update('meetingDate') } }} />
        <Combobox label="Часовой пояс" required disabled={busy} options={zones} maxResults={zones.length}
          value={timeZone} error={errors.timeZone}
          onChange={(value) => {
            setTimeZone(value)
            if (!dateTouched && !previous) setMeetingDate(todayInZone(value))
            update('timeZone')
          }} />
      </div>
      {!audioMode && participantsField}
    </div>
  )

  return <>
    <ImportFormCard className="ri-card" noValidate onSubmit={submit}>
      <fieldset disabled={busy}>
        <legend>{previous ? 'Обновление встречи' : 'Новая встреча'}</legend>
        {!previous && prefill?.agendaId && (
          <div className="ri-agenda-banner" role="note">
            <span>Встреча создаётся по сохранённой повестке — название, дата и ведущие подставлены.</span>
            {navigate && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => navigate('/agendas/' + encodeURIComponent(prefill.agendaId!))}
              >
                Открыть повестку ↗
              </Button>
            )}
          </div>
        )}
        <Tabs<'text' | 'file' | 'audio'>
          className="ri-sources" aria-label="Ввод расшифровки" value={source}
          onChange={(value) => { setSource(value); update('transcript') }}
          items={[
            { value: 'text', label: 'Текст', disabled: busy || audioActive, content: (
              <TextArea label="Расшифровка" minRows={7} placeholder={'Анна: Смету отправим к пятнице.\nОлег: Договор проверю завтра.'} value={text} error={errors.transcript}
                onValueChange={value => { setText(value); update('transcript') }} />
            ) },
            { value: 'file', label: 'Файл', disabled: busy || audioActive, content: <>
              <FileDropzone label="Файл расшифровки" disabled={busy} accept=".txt,.json,text/plain,application/json"
                hint="Поддерживаются текстовые расшифровки TXT и JSON"
                onFiles={([selected]) => { setFile(selected); update('transcript') }}
                onReject={([issue]) => {
                  setFile(undefined)
                  update('transcript')
                  setErrors((current) => ({ ...current, transcript: issue.message }))
                }} />
              {errors.transcript && <span role="alert">{errors.transcript}</span>}
              {file && <span className="ri-file-name">{file.name}</span>}
            </> },
            ...(onImported ? [{ value: 'audio' as const, label: (
              <><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M2 7v2M6 3v10M10 5v6M14 7v2" />
              </svg>Аудио</>
            ), disabled: busy, content: (
              <AudioImport
                meeting={{ title: title.trim(), meetingDate, timeZone: timeZone.trim(), participants: participantNames(participants) }}
                resumeJobId={resumeJobId}
                onResumeCleared={onResumeCleared}
                onJobChange={onAudioJobChange}
                onSaved={onImported}
                onSaving={setBusy}
                onActive={setAudioActive}
              >{details}</AudioImport>
            ) }] : []),
          ]}
        />
        {source !== 'audio' && details}
        {source !== 'audio' && <div className="ri-actions ri-form-footer">
          <Button variant="secondary" type="button" onClick={() => void prepare(false, false)}>Предпросмотр</Button>
          {canSaveAndAnalyze ? (
            <>
              <Button variant="secondary" type="submit">Сохранить встречу</Button>
              <Button type="button" className="ri-primary" onClick={() => void prepare(true, true)}>Сохранить и разобрать</Button>
            </>
          ) : (
            <Button type="submit">{previous ? 'Сохранить редакцию' : 'Сохранить встречу'}</Button>
          )}
          {onCancel && <Button variant="secondary" type="button" onClick={onCancel}>Отмена</Button>}
        </div>}
      </fieldset>
      {busy && <div role="status">
        <ProgressBar
          height={14}
          tone="pine"
          label={
            analyzingProgress
              ? runProgressLabel(analyzingProgress.event)
              : source === 'audio'
                ? 'Сохраняем встречу…'
                : 'Обрабатываем расшифровку…'
          }
          value={analyzingProgress ? runProgressPercent(analyzingProgress) : undefined}
        />
      </div>}
      {error && <p role="alert">{error}</p>}
    </ImportFormCard>
    {preview && <ImportCard className="ri-card"><h2>Предпросмотр расшифровки</h2>
      {previewLimit && !sandbox && <p role="alert">{previewLimit} Вы можете сохранить оригинал или разбить текст на части.</p>}
      <SegmentPreview transcript={preview} /></ImportCard>}
  </>
}

function MeetingIndex({
  access,
  navigate,
  initialSource,
  draft,
  aiParse,
  embedded,
  teamMode,
  canInvite,
  prefill,
}: {
  draft?: MeetingDraft
  aiParse: boolean
  embedded?: boolean
  teamMode?: boolean
  canInvite?: boolean
  prefill?: MeetingPrefill
  initialSource?: ImportRoute['initialSource']
  access: MeetingAccess
  navigate?: (path: string) => void
}) {
  function openMeeting(id: string) {
    if (navigate) navigate(`/meetings/${encodeURIComponent(id)}`)
    else location.assign(meetingHref(id))
  }
  const sharedMode = access === sharedMeetings && !sandbox
  const loadDrafts = Boolean(embedded && sharedMode)
  const teamMembers = useTeamMemberNames(Boolean(teamMode && sharedMode))
  const [meetings, setMeetings] = useState<MeetingSummary[] | null>(() => draft?.meetings ?? null)
  const [audioJobs, setAudioJobs] = useState<audioApi.JobSummary[]>([])
  const [resumeJobId, setResumeJobId] = useState<string | undefined>()
  const [filter, setFilter] = useState<MeetingStatusFilter>('all')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [jobsTick, setJobsTick] = useState(0)

  const refreshAudioJobs = useCallback(() => {
    setJobsTick(n => n + 1)
  }, [])

  useEffect(() => {
    if (!loadDrafts || typeof audioApi.list !== 'function') return
    const controller = new AbortController()
    void audioApi.list(controller.signal)
      .then(jobs => {
        if (!controller.signal.aborted) setAudioJobs(jobs)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [loadDrafts, jobsTick])

  useEffect(() => {
    if (!loadDrafts) return
    const hasRunning = audioJobs.some(job => job.status === 'queued' || job.status === 'processing')
    if (!hasRunning) return
    const timer = window.setTimeout(() => setJobsTick(n => n + 1), 3000)
    return () => window.clearTimeout(timer)
  }, [loadDrafts, audioJobs])

  async function cancelAudioDraft(jobId: string) {
    const controller = new AbortController()
    try {
      await audioApi.cancel(jobId, controller.signal)
      if (resumeJobId === jobId) setResumeJobId(undefined)
      refreshAudioJobs()
    } catch {
      /* ignore cancel error */
    }
  }

  useEffect(() => {
    if (
      attempt === 0 &&
      draft?.meetings &&
      !draft.pending &&
      draft.loadedAt &&
      Date.now() - draft.loadedAt < 2000
    ) {
      return
    }
    let stale = false
    const promise = attempt === 0 && draft?.pending
      ? draft.pending
      : access.list().then((items) => {
          if (draft) {
            draft.meetings = items
            draft.loadedAt = Date.now()
          }
          return items
        })
    promise.then((items) => {
      if (stale) return
      setMeetings(items)
    })
      .catch((issue) => { if (!stale) setError(message(issue)) })
    return () => { stale = true }
  }, [access, attempt, draft])

  const activeCount = meetings ? meetings.filter(m => !m.archived).length : 0
  const archivedCount = meetings ? meetings.filter(m => m.archived).length : 0

  return <>
    <header className="ri-pagehead">
      <p className="ri-eyebrow">Реплика / Встречи</p>
      <h1>Встречи</h1>
      <p className="ri-muted">{access === sharedMeetings ? 'Вставьте текст, загрузите файл расшифровки или выберите «Аудио» для записи и распознавания речи.' : 'Вставьте текст или загрузите файл расшифровки.'}</p>
    </header>
    <div className="ri-workspace-grid">
      <div className="ri-form-col">
        <MeetingForm
          draft={draft}
          aiParse={aiParse}
          teamMembers={teamMembers}
          prefill={prefill}
          navigate={navigate}
          resumeJobId={resumeJobId}
          onResumeCleared={() => setResumeJobId(undefined)}
          onAudioJobChange={refreshAudioJobs}
          initialSource={initialSource}
          access={access}
          onImported={access === sharedMeetings ? id => {
            if (draft) {
              draft.current = undefined
              draft.meetings = undefined
              draft.loadedAt = undefined
              draft.pendingError = undefined
            }
            setAttempt(n => n + 1)
            refreshAudioJobs()
            openMeeting(id)
          } : undefined}
          onSaved={(meeting, analyzeError) => {
            if (draft) {
              draft.meetings = undefined
              draft.loadedAt = undefined
              draft.byId ??= new Map()
              draft.byId.set(`${meeting.id}:`, meeting)
              draft.pendingError = analyzeError
                ? { meetingId: meeting.id, text: analyzeError.text, planLimit: analyzeError.planLimit }
                : undefined
            }
            setAttempt(n => n + 1)
            openMeeting(meeting.id)
          }}
          onAnalyzed={(meeting, protocolPath) => {
            if (draft) {
              draft.meetings = undefined
              draft.loadedAt = undefined
              draft.byId?.delete(`${meeting.id}:`)
              draft.pendingError = undefined
            }
            setAttempt(n => n + 1)
            if (navigate && protocolPath.startsWith('/')) navigate(protocolPath)
            else location.assign(protocolPath.startsWith('/') ? routeHref(protocolPath) : protocolPath)
          }}
        />
      </div>
      <aside className="ri-list-col" aria-label="Сохранённые встречи">
        <ImportCard className="ri-card ri-saved-card">
          <div className="ri-card-head">
            <h2>Сохранённые встречи</h2>
            {meetings && activeCount > 0 && <span className="ri-count">{activeCount}</span>}
          </div>
          {meetings && (meetings.length > 0 || archivedCount > 0) && (
            <div className="ri-filter-bar">
              <SearchField
                label="Поиск встреч"
                hideLabel
                placeholder="Поиск по названию…"
                value={query}
                onValueChange={setQuery}
              />
              <div className="ri-filter-pills" role="group" aria-label="Фильтр по статусу">
                {([
                  ['all', 'Все'],
                  ['ready', 'К разбору'],
                  ['draft', 'Черновик'],
                  ['published', 'Опубликовано'],
                  ...(archivedCount > 0 ? [['archived', `Архив (${archivedCount})`] as const] : []),
                ] as const).map(([key, label]) => (
                  <ButtonBase
                    key={key}
                    type="button"
                    className="ri-filter-pill"
                    aria-pressed={filter === key}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </ButtonBase>
                ))}
              </div>
            </div>
          )}
          {error ? <div className="ri-stack">
            <p role="alert">{error}</p>
            <Button type="button" variant="secondary" onClick={() => {
              setError('')
              setAttempt(n => n + 1)
            }}>Повторить</Button>
          </div> : (
            <MeetingList
              meetings={meetings}
              audioJobs={audioJobs}
              filter={filter}
              query={query}
              canInvite={canInvite}
              navigate={navigate}
              onOpenAudioJob={jobId => setResumeJobId(jobId)}
              onCancelAudioJob={jobId => void cancelAudioDraft(jobId)}
            />
          )}
        </ImportCard>
      </aside>
    </div>
  </>
}

function SavedRoute({ meetingId, segmentId, access, navigate, aiParse, teamMode, draft }: { aiParse: boolean; teamMode?: boolean; meetingId: string; segmentId?: string; access: MeetingAccess; navigate?: (path: string) => void; draft?: MeetingDraft }) {
  const revision = segmentId?.split(':')[0]
  const detailKey = `${meetingId}:${revision ?? ''}`
  const teamMembers = useTeamMemberNames(Boolean(teamMode && access === sharedMeetings && !sandbox))
  const [saved, setSaved] = useState<SavedMeeting | undefined>(() => {
    const cached = draft?.byId?.get(detailKey)
    if (!cached) return undefined
    if (segmentId && !cached.transcript.segments.some((s) => s.id === segmentId)) return undefined
    return cached
  })
  const [error, setError] = useState('')
  useEffect(() => {
    let stale = false
    async function load() {
      try {
        const meeting = await access.get(meetingId, revision)
        if (!meeting) throw new Error('Встреча не найдена.')
        if (segmentId && !meeting.transcript.segments.some((s) => s.id === segmentId)) throw new Error('Реплика не найдена.')
        if (!stale) {
          if (draft) {
            draft.byId ??= new Map()
            draft.byId.set(detailKey, meeting)
          }
          setSaved(meeting)
        }
      } catch (issue) {
        if (!stale) {
          draft?.byId?.delete(detailKey)
          setSaved(undefined)
          setError(message(issue))
        }
      }
    }
    void load()
    return () => { stale = true }
  }, [meetingId, segmentId, revision, detailKey, access, draft])

  const initialPendingError = useRef(
    draft?.pendingError?.meetingId === meetingId
      ? { text: draft.pendingError.text, planLimit: draft.pendingError.planLimit }
      : undefined,
  ).current
  useEffect(() => {
    if (draft?.pendingError?.meetingId === meetingId) {
      draft.pendingError = undefined
    }
  }, [draft, meetingId])
  if (error) return <><p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p><p role="alert">{error}</p></>
  if (!saved) {
    return (
      <>
        <p className="ri-back"><a href={routeHref('/meetings')} onClick={spaClick('/meetings', navigate)}>← Все встречи</a></p>
        <div role="status" className="ri-card ri-skeleton-stack" aria-busy="true">
          <ImportSkeletonBar className="ri-skeleton ri-skel-title" />
          <ImportSkeletonBar className="ri-skeleton ri-skel-sub" />
          <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
          <ImportSkeletonBar className="ri-skeleton ri-skel-row" />
          <span className="ri-sr-only">Загрузка встречи…</span>
        </div>
      </>
    )
  }
  if (!segmentId) return (
    <SavedMeetingView
      aiParse={aiParse}
      teamMode={teamMode}
      meeting={saved}
      access={access}
      teamMembers={teamMembers}
      navigate={navigate}
      initialError={initialPendingError}
      onUpdated={(updated) => {
        if (draft) {
          draft.meetings = undefined
          draft.loadedAt = undefined
          draft.byId ??= new Map()
          draft.byId.set(detailKey, updated)
        }
        setSaved(updated)
      }}
      onDeleted={() => {
        if (draft) {
          draft.meetings = undefined
          draft.loadedAt = undefined
          draft.byId?.delete(detailKey)
        }
      }}
      onRunCreated={() => {
        if (draft) {
          draft.meetings = undefined
          draft.loadedAt = undefined
          draft.byId?.delete(detailKey)
        }
      }}
    />
  )
  const segments = saved.transcript.segments
  const segment = segments.find((s) => s.id === segmentId)
  if (!segment) return <p role="alert">Реплика не найдена.</p>
  const position = segments.findIndex((item) => item.id === segment.id)
  const before = segments[position - 1]
  const after = segments[position + 1]
  const savedMeetingPath = `/meetings/${encodeURIComponent(saved.id)}`
  return <>
    <p className="ri-back"><a href={meetingHref(saved.id)} onClick={spaClick(savedMeetingPath, navigate)}>К встрече</a></p>
    <h1>Исходная реплика</h1>
    <ImportCard className="ri-card">
      <h2>{saved.title}</h2>
      {segment.startMs !== null && <p className="ri-muted">{segmentTime(saved.transcript, segment)}</p>}
      {before && <p className="ri-muted">Перед репликой: {before.rawText}</p>}
      <blockquote>{segment.rawText}</blockquote>
      {after && <p className="ri-muted">После реплики: {after.rawText}</p>}
    </ImportCard>
  </>
}

export default function MeetingImportScreen({
  initialSource,
  draft,
  aiParse = true,
  meetingId,
  segmentId,
  shared = false,
  embedded = false,
  teamMode = false,
  canInvite = false,
  prefill,
  navigate,
}: ImportRoute) {
  const access = shared ? sharedMeetings : localMeetings
  const content = (
    <>
      <Global styles={importGlobalStyles} />
      {meetingId ? (
        <SavedRoute
          aiParse={aiParse}
          teamMode={teamMode}
          access={access}
          draft={draft}
          key={JSON.stringify([meetingId, segmentId, shared])}
          meetingId={meetingId}
          segmentId={segmentId}
          navigate={navigate}
        />
      ) : (
        <MeetingIndex
          draft={draft}
          aiParse={aiParse}
          embedded={embedded}
          teamMode={teamMode}
          canInvite={canInvite}
          prefill={prefill}
          key={JSON.stringify([shared, prefill?.agendaId ?? ''])}
          initialSource={initialSource}
          access={access}
          navigate={navigate}
        />
      )}
    </>
  )
  if (embedded) {
    return (
      <ImportSurface className="replica-import" aria-label="Импорт и список встреч">
        {content}
      </ImportSurface>
    )
  }
  return <ImportMainSurface className="replica-import">{content}</ImportMainSurface>
}
