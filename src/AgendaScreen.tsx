import { Button, ButtonBase, DatePicker, Dialog, ProgressBar, SearchField, TextArea, TextField } from '@replica/ui'
import { Global, css } from '@emotion/react'
import styled from '@emotion/styled'
import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { routeHref, type RouteLocation } from './releaseRuntime'
import { apiJson, type AgendaSuggestCommand, type AgendaSuggestion } from './apiClient'
import board from '../fixtures/team_board_sample.json'
import {
  agendaText,
  formatDate,
  isPositiveMinutes,
  linkedQuestion,
  linkedTask,
  listAgendaSources,
  moveTopic,
  sourceKey,
  totalMinutes,
  validationError,
  type Agenda,
  type AgendaItem,
  type AgendaSource,
} from './agendaModel'
import {
  AgendaConflict,
  deleteAgenda as deleteLocalAgenda,
  getAgenda as getLocalAgenda,
  listAgendas as listLocalAgendas,
  patchAgenda as patchLocalAgenda,
  saveAgenda as saveLocalAgenda,
} from './agendaStorage'
import {
  replicaTheme,
  resolveTheme,
  shimmerKeyframes,
  viewEnterKeyframes,
  waveBreatheKeyframes,
} from './theme'

const agendaGlobalStyles = css`
  .replica-agenda {
    --ra-ink: ${replicaTheme.ink};
    --ra-muted: ${replicaTheme.muted};
    --ra-paper: ${replicaTheme.paper};
    --ra-line: ${replicaTheme.line};
    --ra-border: ${replicaTheme.border};
    --ra-border-strong: ${replicaTheme.borderStrong};
    --ra-shadow: ${replicaTheme.shadows.card};
    --ra-shadow-hover: ${replicaTheme.shadows.cardHover};
    --ra-pine: ${replicaTheme.pine};
    --ra-pine-hover: ${replicaTheme.pineHover};
    --ra-lime: ${replicaTheme.lime};
    --ra-ease: ${replicaTheme.motion.ease};
    display: grid;
    grid-template-columns: 224px minmax(0, 1fr);
    min-height: 100vh;
    margin: -8px;
    background: var(--ra-paper);
    color: var(--ra-ink);
    font: 15px/1.5 Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
  }

  .replica-agenda *, .replica-agenda *::before, .replica-agenda *::after { box-sizing: border-box; }
  .replica-agenda :is(button, input, textarea) { font: inherit; }
  .replica-agenda :is(button, a):focus-visible {
    outline: 3px solid rgba(16, 63, 54, 0.35);
    outline-offset: 2px;
  }
  .replica-agenda a { color: inherit; }
  .replica-agenda h1, .replica-agenda h2 { margin: 0; line-height: 1.12; }
  .replica-agenda h1 { font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px)); letter-spacing: -0.045em; font-weight: 700; }
  .replica-agenda h2 { font-size: 20px; line-height: 1.25; letter-spacing: -0.03em; }
  .replica-agenda p { margin: 8px 0; }
  .replica-agenda .ra-num { font-variant-numeric: tabular-nums; }
  .replica-agenda .ra-sr-only {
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

  .replica-agenda .ra-nav {
    background: linear-gradient(180deg, #0d322b 0%, #134138 100%);
    color: white;
    padding: 28px 16px;
  }
  .replica-agenda .ra-brand {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 0 10px;
    color: white;
    font-size: 24px;
    font-weight: 730;
    letter-spacing: -0.05em;
    text-decoration: none;
  }
  .replica-agenda .ra-brand span {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    color: var(--ra-pine);
    background: var(--ra-lime);
    font-size: 16px;
  }
  .replica-agenda .ra-nav nav { margin-top: 36px; }
  .replica-agenda .ra-nav nav a {
    display: block;
    padding: 11px 14px;
    border-radius: 11px;
    background: var(--ra-lime);
    color: #0f342c;
    font-size: 16px;
    font-weight: 660;
    text-decoration: none;
    box-shadow: 0 4px 16px -4px rgba(216, 246, 162, 0.35);
  }
  .replica-agenda .ra-workspace { min-width: 0; }
  .replica-agenda .ra-top {
    padding: 18px clamp(18px, 4vw, 58px);
    border-bottom: 1px solid rgba(16, 63, 54, 0.09);
    background: rgba(244, 246, 240, 0.88);
    color: var(--ra-muted);
    font-size: 13px;
  }
  .replica-agenda .ra-top span { margin: 0 5px; }
  .replica-agenda .ra-main { max-width: 1330px; margin: auto; padding: 26px clamp(16px, 4vw, 58px) 42px; }

  .replica-agenda .ra-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 24px;
  }

  .replica-agenda .ra-back {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 640;
    color: var(--ra-pine);
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }

  .replica-agenda .ra-back:hover {
    color: var(--ra-pine-hover);
    text-decoration-color: var(--ra-pine-hover);
  }

  .replica-agenda .ra-hero {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    margin: 20px 0;
    padding: 28px 32px;
    border-radius: 18px;
    background:
      radial-gradient(circle at 86% 26%, rgba(216, 246, 162, 0.2), transparent 52%),
      linear-gradient(135deg, #0d322b 0%, #13443a 62%, #185145 100%);
    color: white;
    box-shadow: ${replicaTheme.shadows.hero};
  }

  .replica-agenda .ra-hero h2,
  .replica-agenda .ra-hero p {
    max-width: 72%;
    overflow-wrap: anywhere;
  }

  .replica-agenda .ra-hero h2 {
    font-size: clamp(24px, 3.2vw, 38px);
    line-height: 1.12;
  }

  .replica-agenda .ra-hero p {
    color: #def0df;
    font-size: 13.5px;
    margin-bottom: 0;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda .ra-wave {
    display: flex;
    position: absolute;
    inset: 14% 4% 14% auto;
    z-index: -1;
    width: 23%;
    align-items: center;
    justify-content: center;
    gap: clamp(2px, 0.4vw, 5px);
    opacity: 0.78;
  }

  .replica-agenda .ra-wave i {
    flex: 0 1 5px;
    background: linear-gradient(180deg, #d8f6a2 0%, rgba(185, 223, 135, 0.5) 100%);
    border-radius: 6px;
    transform-origin: center;
    animation: ${waveBreatheKeyframes} 4.4s ease-in-out infinite;
  }

  .replica-agenda .ra-wave i:nth-child(2n) { animation-delay: 0.4s; }
  .replica-agenda .ra-wave i:nth-child(3n) { animation-delay: 0.85s; }
  .replica-agenda .ra-wave i:nth-child(5n) { animation-delay: 1.3s; }

  .replica-agenda .ra-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(265px, 0.44fr);
    gap: 20px;
    align-items: start;
  }

  .replica-agenda .ra-stack {
    container-type: inline-size;
    display: grid;
    gap: 20px;
    min-width: 0;
  }

  .replica-agenda .ra-box {
    min-width: 0;
    margin: 0;
    padding: 24px;
    border: 1px solid var(--ra-border);
    border-radius: 16px;
    background: #ffffff;
    box-shadow: var(--ra-shadow);
  }

  .replica-agenda .ra-summary {
    position: sticky;
    top: 88px;
  }

  .replica-agenda legend {
    float: left;
    width: 100%;
    margin: 0 0 16px;
    padding: 0;
    font-size: 20px;
    line-height: 1.25;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--ra-ink);
  }

  .replica-agenda legend + * { clear: both; }
  .replica-agenda .ra-topics:empty { display: none; }
  .replica-agenda .ra-box > p + .ra-topics:empty + .ra-actions { margin-top: 16px; }

  .replica-agenda .ra-meta-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(208px, 0.65fr) 116px;
    gap: 16px;
  }

  .replica-agenda textarea {
    resize: none;
    line-height: 1.55;
  }

  .replica-agenda :is(.ra-button, .ra-alt, .ra-text-button) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    max-width: 100%;
    white-space: normal;
    min-height: 40px;
    padding: 9px 14px;
    border: 1.5px solid transparent;
    border-radius: 10px;
    font-size: 13.5px;
    font-weight: 640;
    line-height: 1.25;
    text-decoration: none;
    cursor: pointer;
    transition:
      background 0.16s ease,
      border-color 0.16s ease,
      color 0.16s ease,
      transform 0.16s var(--ra-ease),
      box-shadow 0.16s ease;
  }

  .replica-agenda .ra-button {
    color: white;
    background: var(--ra-pine);
    border-color: var(--ra-pine);
  }

  .replica-agenda .ra-button:hover:not(:disabled) {
    background: var(--ra-pine-hover);
    border-color: var(--ra-pine-hover);
    transform: translateY(-1px);
    box-shadow: 0 6px 16px -6px rgba(16, 63, 54, 0.42);
  }

  .replica-agenda .ra-button:active:not(:disabled) {
    transform: scale(0.985);
  }

  .replica-agenda .ra-alt {
    color: var(--ra-pine);
    border-color: #cfd9d2;
    background: #ffffff;
  }

  .replica-agenda .ra-alt:hover:not(:disabled) {
    background: #f1f6ec;
    border-color: #afc2b5;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px -6px rgba(16, 63, 54, 0.16);
  }

  .replica-agenda .ra-alt:active:not(:disabled) {
    transform: scale(0.985);
  }

  .replica-agenda .ra-text-button {
    color: var(--ra-pine);
    background: transparent;
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
  }

  .replica-agenda .ra-text-button:hover {
    color: var(--ra-pine-hover);
    text-decoration-color: var(--ra-pine-hover);
  }

  .replica-agenda button:disabled {
    opacity: 0.48;
    cursor: default;
  }

  .replica-agenda .ra-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .replica-agenda .ra-saved {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    justify-items: start;
  }

  .replica-agenda .ra-saved > :is(.ra-list, .ra-skeleton-stack) {
    width: 100%;
    margin: 0;
  }

  .replica-agenda .ra-saved-head {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }

  .replica-agenda .ra-group-title {
    margin: 4px 0 -8px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ra-muted);
  }

  .replica-agenda .ra-filter-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .replica-agenda .ra-filter-pill {
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid var(--ra-border);
    background: #f5f8f3;
    color: var(--ra-muted);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
  }

  .replica-agenda .ra-filter-pill[aria-pressed='true'] {
    background: var(--ra-pine);
    border-color: var(--ra-pine);
    color: #ffffff;
  }

  .replica-agenda .ra-lead-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 2px;
  }

  .replica-agenda .ra-lead-chip {
    padding: 3px 9px;
    border-radius: 999px;
    border: 1px solid var(--ra-border);
    background: #ffffff;
    color: var(--ra-pine);
    font-size: 12px;
    font-weight: 560;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease;
  }

  .replica-agenda .ra-lead-chip[aria-pressed='true'] {
    background: #e4efe5;
    border-color: var(--ra-pine);
    font-weight: 660;
  }

  .replica-agenda .ra-archived-badge {
    display: inline-flex;
    align-items: center;
    margin-left: 8px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 650;
    background: #edf1ef;
    color: #465b53;
    vertical-align: middle;
  }

  .replica-agenda .ra-summary-divider {
    width: 100%;
    height: 1px;
    background: var(--ra-border);
    margin: 4px 0;
  }

  .replica-agenda .ra-danger-btn {
    color: #a52922;
    border-color: rgba(185, 56, 44, 0.28);
  }

  .replica-agenda .ra-danger-btn:hover:not(:disabled) {
    background: #fdeceb;
    border-color: rgba(185, 56, 44, 0.45);
  }

  .replica-agenda :is(.ra-list, .ra-hero, .ra-source) {
    overflow-wrap: anywhere;
  }

  .replica-agenda .ra-list,
  .replica-agenda .ra-topics {
    margin: 0 0 16px;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 12px;
  }

  .replica-agenda .ra-picker .ra-list li,
  .replica-agenda .ra-agenda-link {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 8px 16px;
    padding: 16px;
    border: 1px solid var(--ra-border);
    border-radius: 13px;
    background: ${replicaTheme.surfaceSoft};
    transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
  }

  .replica-agenda .ra-picker .ra-list li:hover,
  .replica-agenda .ra-agenda-link:is(:hover, :focus-visible) {
    border-color: var(--ra-border-strong);
    background: #ffffff;
    box-shadow: var(--ra-shadow-hover);
  }

  .replica-agenda .ra-picker .ra-list span,
  .replica-agenda .ra-source {
    display: block;
    color: var(--ra-muted);
    font-size: 12.5px;
  }

  .replica-agenda .ra-heading > div { flex: 1 1 420px; }
  .replica-agenda .ra-heading .ra-intro {
    margin: 8px 0 0;
    color: var(--ra-muted);
    font-size: 14px;
    text-wrap: pretty;
  }
  .replica-agenda .ra-agenda-link {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    gap: 16px;
    text-decoration: none;
    color: var(--ra-pine);
  }
  .replica-agenda .ra-agenda-link strong {
    font-size: 16px;
    font-weight: 660;
  }
  .replica-agenda .ra-date {
    width: 52px;
    display: grid;
    text-align: center;
    border-radius: 12px;
    padding: 6px 0;
    color: var(--ra-pine);
    background: #e4efe5;
    font-size: 12px;
    line-height: 1.25;
    font-weight: 600;
  }
  .replica-agenda .ra-date b { font-size: 19px; line-height: 1.1; }
  .replica-agenda .ra-duration {
    color: var(--ra-muted);
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 550;
  }
  .replica-agenda .ra-chevron { transition: transform 180ms var(--ra-ease); }
  @media (prefers-reduced-motion: no-preference) {
    .replica-agenda .ra-agenda-link:hover .ra-chevron { transform: translateX(3px); }
  }
  @media (max-width: 600px) {
    .replica-agenda .ra-heading > div { flex-basis: 100%; }
    .replica-agenda .ra-agenda-link {
      grid-template-columns: auto minmax(0, 1fr) auto;
      gap: 4px 10px;
      padding: 12px;
    }
    .replica-agenda .ra-agenda-link strong { font-size: 15px; }
    .replica-agenda .ra-date { grid-row: 1 / 3; width: 44px; }
    .replica-agenda .ra-duration { grid-column: 2; }
    .replica-agenda .ra-chevron { grid-area: 1 / 3 / 3; }
  }

  .replica-agenda .ra-topic {
    display: grid;
    grid-template-columns: 34px minmax(0, 1fr);
    align-items: start;
    gap: 10px 12px;
    padding: 14px;
    border: 1px solid var(--ra-border);
    border-radius: 14px;
    background: #fbfcf9;
    transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
  }

  .replica-agenda .ra-topic:focus-within {
    border-color: #749d86;
    background: #f8fbf6;
  }

  .replica-agenda .ra-topic:hover {
    border-color: var(--ra-border-strong);
    background: #ffffff;
    box-shadow: 0 4px 14px -10px rgba(16, 63, 54, 0.22);
  }

  .replica-agenda .ra-number {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 30px;
    border-radius: 9px;
    background: #e7f0e4;
    color: var(--ra-pine);
    text-align: center;
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda .ra-topic-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 92px;
    gap: 14px 12px;
  }

  .replica-agenda .ra-topic-fields > :first-child,
  .replica-agenda .ra-source {
    grid-column: 1 / -1;
  }

  .replica-agenda .ra-topic-fields > :first-child input {
    font-weight: 640;
  }

  .replica-agenda .ra-source a {
    color: var(--ra-pine);
    font-weight: 620;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .replica-agenda .ra-reason {
    margin-top: -4px;
  }

  .replica-agenda .ra-suggest-note {
    margin: 12px 0 0;
    font-size: 13.5px;
    color: var(--ra-muted);
    overflow-wrap: anywhere;
  }

  .replica-agenda .ra-suggest-note[role="alert"] {
    color: ${replicaTheme.red};
    font-weight: 560;
  }

  .replica-agenda .ra-topic-actions {
    grid-column: 2;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .replica-agenda .ra-topic-actions .ra-delete { margin-inline-start: auto; }

  .replica-agenda .ra-topic-actions button {
    min-height: 34px;
    padding: 5px 10px;
    font-size: 12.5px;
  }

  .replica-agenda .ra-delete {
    color: ${replicaTheme.red};
  }

  .replica-agenda .ra-delete:hover:not(:disabled) {
    background: #fff3f1;
    border-color: #dfb2aa;
  }

  .replica-agenda .ra-picker {
    margin-top: 14px;
    padding: 14px;
    border: 1px solid var(--ra-border);
    border-radius: 14px;
    background: #f4f7f0;
    display: grid;
    gap: 12px;
  }

  .replica-agenda .ra-picker .ra-list {
    margin-bottom: 0;
  }

  .replica-agenda .ra-summary-actions {
    display: grid;
    gap: 8px;
    margin-top: 20px;
  }

  .replica-agenda .ra-budget {
    margin: 20px 0 16px;
    font-size: 16px;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda .ra-budget strong {
    font-size: 42px;
    line-height: 1;
    letter-spacing: -0.055em;
    color: var(--ra-pine);
  }

  .replica-agenda .ra-balance {
    margin: 12px 0 0;
    color: var(--ra-pine);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda .ra-over {
    padding: 7px 10px;
    border-radius: 10px;
    background: #fff0d6;
    color: ${replicaTheme.amberDark};
    font-size: 13px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda [role="alert"] { color: ${replicaTheme.red}; font-weight: 560; }
  .replica-agenda #ra-preview { margin-top: 12px; }

  .replica-agenda .ra-skeleton-stack {
    display: grid;
    gap: 12px;
  }

  .replica-agenda .ra-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }

  .replica-agenda .ra-skel-title { width: 52%; height: 28px; }
  .replica-agenda .ra-skel-row { width: 100%; height: 54px; border-radius: 12px; }

  .replica-agenda.ra-embedded {
    display: block;
    min-height: 0;
    margin: 0;
    background: transparent;
  }

  .replica-agenda .ra-eyebrow {
    line-height: 1.4;
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ra-muted);
  }

  @media (max-width: 1060px) {
    .replica-agenda:not(.ra-embedded) { grid-template-columns: 175px minmax(0, 1fr); }
  }

  @container (max-width: 600px) {
    .replica-agenda .ra-meta-fields { grid-template-columns: minmax(0, 1fr) 116px; }
    .replica-agenda .ra-meta-fields > :first-child { grid-column: 1 / -1; }
  }

  @media (max-width: 900px) {
    .replica-agenda { display: block; }
    .replica-agenda .ra-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; }
    .replica-agenda .ra-nav nav { margin-top: 0; }
    .replica-agenda .ra-top { padding: 10px 16px; }
    .replica-agenda .ra-hero { padding: 20px; }
    .replica-agenda .ra-grid { grid-template-columns: minmax(0, 1fr); }
    .replica-agenda .ra-summary { position: static; }
    .replica-agenda .ra-topic-actions button { min-height: 44px; }
  }

  @media (max-width: 760px) {
    .replica-agenda :is(input, textarea) { font-size: 16px; }
    .replica-agenda :is(.ra-button, .ra-alt) { min-height: 42px; }
  }

  @media (max-width: 520px) {
    .replica-agenda .ra-hero h2, .replica-agenda .ra-hero p { max-width: 100%; }
    .replica-agenda .ra-wave { display: none; }
  }

  @container (max-width: 400px) {
    .replica-agenda .ra-meta-fields,
    .replica-agenda .ra-topic-fields,
    .replica-agenda .ra-topic { grid-template-columns: minmax(0, 1fr); }
    .replica-agenda .ra-topic-actions { grid-column: 1; }
    .replica-agenda .ra-actions button { width: 100%; }
  }

  @media (max-width: 600px) {
    .replica-agenda .ra-heading { margin-bottom: 16px; }
    .replica-agenda .ra-heading .ra-button { width: 100%; }
    .replica-agenda :is(.ra-stack, .ra-grid, .ra-saved) { gap: 16px; }
    .replica-agenda .ra-hero { margin: 16px 0; }
    .replica-agenda .ra-box { padding: 16px; }
  }

  @media (prefers-reduced-motion: reduce) {
    .replica-agenda .ra-wave i,
    .replica-agenda .ra-skeleton {
      animation: none !important;
    }
    .replica-agenda *,
    .replica-agenda *::before,
    .replica-agenda *::after {
      transition-duration: 0.01ms !important;
    }
  }
`

export const AgendaSurface = styled.div`
  min-width: 0;
  color: ${({ theme }) => resolveTheme(theme).ink};

  @media (prefers-reduced-motion: no-preference) {
    .ra-list[data-animate] {
      animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
    }
  }
`

const AgendaHero = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.hero};
`

const AgendaBox = styled.section`
  min-width: 0;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

const AgendaSummaryAside = styled.aside`
  min-width: 0;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

const AgendaTopicItem = styled.li`
  border-radius: 14px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  background: #fbfcf9;
`

const AgendaSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
`

type MeetingItemSource = {
  source?: { meetingId: string; segmentId: string } | null
  sourceRevisionId?: string
}

export type AgendaHostServices = {
  listAgendas: () => Promise<Agenda[]>
  getAgenda: (id: string) => Promise<Agenda | undefined>
  saveAgenda: (draft: Agenda, expectedRevision: number) => Promise<Agenda>
  patchAgenda?: (id: string, patch: { archived?: boolean }) => Promise<Agenda>
  deleteAgenda?: (id: string) => Promise<void>
  suggestAgenda?: (command: AgendaSuggestCommand) => Promise<AgendaSuggestion>
  listMeetings: () => Promise<{ id: string; title: string }[]>
  listTasks: () => Promise<({ id: string; meetingId: string; title: string; assignee?: string | null; status: string } & MeetingItemSource)[]>
  listQuestions: () => Promise<({ id: string; meetingId: string; text: string; status: string } & MeetingItemSource)[]>
  subscribe?: (entity: 'run' | 'task' | 'question' | 'agenda', fn: () => void) => () => void
}

export type AgendaCache = {
  agendas?: Agenda[]
  loadedAt?: number
  pending?: Promise<Agenda[]>
}

export function prewarmAgendas(cache: AgendaCache, services?: AgendaHostServices): Promise<Agenda[]> {
  if (cache.pending) return cache.pending
  const promise = (services ? services.listAgendas() : listLocalAgendas(board.teamId))
    .then((rows) => {
      cache.agendas = rows
      cache.loadedAt = Date.now()
      return rows
    })
    .finally(() => {
      if (cache.pending === promise) cache.pending = undefined
    })
  cache.pending = promise
  void promise.catch(() => {})
  return promise
}

export type AgendaHostContext = {
  questionId?: string | null
  taskId?: string | null
  teamMode?: boolean
  embedded?: boolean
  aiParseEnabled?: boolean
  navigate?: (path: string) => void
  services?: AgendaHostServices
  cache?: AgendaCache
}

const defaultSources = listAgendaSources(board)
const defaultMeetingNames = new Map(board.meetings.map((meeting) => [meeting.id, meeting.title]))

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

function agendaLink(id: string) {
  return `/agendas/${encodeURIComponent(id)}`
}

/**
 * Browser URL for an agenda. Keeps the host prefix in hash mode
 * (`/meetings-intake#/agendas/…`, `/les#/agendas/…`) so a reload after
 * history.replaceState or location.assign still lands in the app.
 */
export function agendaLocation(id: string, current?: RouteLocation, hashMode?: boolean) {
  return routeHref(agendaLink(id), current, hashMode)
}

function dateToday() {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function newAgenda(): Agenda {
  return {
    id: crypto.randomUUID(),
    teamId: board.teamId,
    revision: 0,
    title: '',
    date: dateToday(),
    budgetMinutes: '20',
    items: [],
  }
}

function SpaLink({
  href,
  className,
  navigate,
  children,
}: {
  href: string
  className?: string
  navigate?: (path: string) => void
  children: ReactNode
}) {
  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!navigate || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return
    }
    event.preventDefault()
    navigate(href)
  }
  return (
    <a className={className} href={routeHref(href)} onClick={onClick}>
      {children}
    </a>
  )
}

function Layout({ embedded, children }: { embedded?: boolean; children: ReactNode }) {
  if (embedded) {
    return (
      <AgendaSurface className="replica-agenda ra-embedded">
        <Global styles={agendaGlobalStyles} />
        <div className="ra-embedded-inner">{children}</div>
      </AgendaSurface>
    )
  }
  return (
    <AgendaSurface className="replica-agenda">
      <Global styles={agendaGlobalStyles} />
      <aside className="ra-nav">
        <a className="ra-brand" href="/"><span aria-hidden="true">▮▏</span> Реплика</a>
        <nav aria-label="Рабочее пространство">
          <a href="/agendas" aria-current="page">Повестка</a>
        </nav>
      </aside>
      <div className="ra-workspace">
        <header className="ra-top">Команда <span>/</span> Повестка</header>
        <main className="ra-main">{children}</main>
      </div>
    </AgendaSurface>
  )
}

function AgendaList({ host }: { host?: AgendaHostContext }) {
  const hadInitialAgendas = useRef(Boolean(host?.cache?.agendas)).current
  const [agendas, setAgendas] = useState<Agenda[] | null>(() => host?.cache?.agendas ?? null)
  const [error, setError] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const services = host?.services
  const cache = host?.cache

  const request = useRef(0)
  const load = useCallback((usePrewarmed = false) => {
    setError('')
    if (
      usePrewarmed &&
      cache?.agendas &&
      !cache.pending &&
      cache.loadedAt &&
      Date.now() - cache.loadedAt < 2000
    ) {
      return
    }
    const current = ++request.current
    const promise = usePrewarmed && cache?.pending
      ? cache.pending
      : (services ? services.listAgendas() : listLocalAgendas(board.teamId)).then((rows) => {
          if (cache) {
            cache.agendas = rows
            cache.loadedAt = Date.now()
          }
          return rows
        })
    promise.then((rows) => {
      if (current !== request.current) return
      setAgendas(rows)
    }).catch(() => {
      if (current === request.current) setError('Не удалось загрузить повестки.')
    })
  }, [cache, services])

  useEffect(() => {
    load(true)
    const unsub = services?.subscribe?.('agenda', () => {
      if (cache) cache.loadedAt = undefined
      load(false)
    })
    return () => {
      request.current++
      unsub?.()
    }
  }, [cache, load, services])

  const today = dateToday()
  const activeAgendas = (agendas ?? []).filter((item) => !item.archived)
  const upcomingAgendas = activeAgendas
    .filter((item) => item.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
  const pastAgendas = activeAgendas
    .filter((item) => item.date < today)
    .sort((a, b) => b.date.localeCompare(a.date))
  const archivedAgendas = (agendas ?? [])
    .filter((item) => Boolean(item.archived))
    .sort((a, b) => b.date.localeCompare(a.date))

  const hasSplit = upcomingAgendas.length > 0 && pastAgendas.length > 0

  const renderAgendaRows = (rows: Agenda[], animate = false) => (
    <ul className="ra-list" data-animate={animate ? '' : undefined}>
      {rows.map((agenda) => (
        <li key={agenda.id}>
          <SpaLink className="ra-agenda-link" href={agendaLink(agenda.id)} navigate={host?.navigate}>
            <time className="ra-date ra-num" dateTime={agenda.date} aria-label={formatDate(agenda.date)}>
              <b>{Number(agenda.date.slice(8, 10))}</b>
              {MONTHS[Number(agenda.date.slice(5, 7)) - 1]}
              {agenda.date.slice(0, 4) !== today.slice(0, 4) && <span>{agenda.date.slice(0, 4)}</span>}
            </time>
            <strong>
              {agenda.title}
              {agenda.archived && <span className="ra-archived-badge">Архив</span>}
            </strong>
            <span className="ra-duration ra-num">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
              </svg>
              {totalMinutes(agenda.items)} мин
            </span>
            <svg className="ra-chevron" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </SpaLink>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <div className="ra-heading">
        <div>
          <p className="ra-eyebrow">Реплика / Подготовка</p>
          <h1>Повестки встреч</h1>
          <p className="ra-intro">Соберите вопросы и поручения с прошлых встреч и распределите время на обсуждение.</p>
        </div>
        <SpaLink className="ra-button" href="/agendas/new" navigate={host?.navigate}>
          Создать повестку
        </SpaLink>
      </div>
      <AgendaBox className="ra-box ra-saved">
        <div className="ra-saved-head">
          <h2>Сохранённые повестки</h2>
          {archivedAgendas.length > 0 && (
            <div className="ra-filter-pills" role="group" aria-label="Фильтр повесток">
              <ButtonBase
                type="button"
                className="ra-filter-pill"
                aria-pressed={!showArchived}
                onClick={() => setShowArchived(false)}
              >
                Активные ({activeAgendas.length})
              </ButtonBase>
              <ButtonBase
                type="button"
                className="ra-filter-pill"
                aria-pressed={showArchived}
                onClick={() => setShowArchived(true)}
              >
                Архив ({archivedAgendas.length})
              </ButtonBase>
            </div>
          )}
        </div>
        {error && (
          <p role="alert">
            {error}{' '}
            <Button type="button" variant="secondary" className="ra-alt" onClick={() => load(false)}>
              Повторить
            </Button>
          </p>
        )}
        {!agendas && !error && (
          <div role="status" className="ra-skeleton-stack" aria-busy="true">
            <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
            <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
            <span className="ra-sr-only">Загружаем повестки…</span>
          </div>
        )}
        {!error && agendas?.length === 0 && <div>
          <strong>Пока нет сохранённых повесток.</strong>
          <p>Создайте первую повестку, добавьте темы и укажите время для каждой.</p>
        </div>}
        {!error && agendas && agendas.length > 0 && showArchived && (
          archivedAgendas.length > 0
            ? renderAgendaRows(archivedAgendas, false)
            : <p>В архиве пока нет повесток.</p>
        )}
        {!error && agendas && agendas.length > 0 && !showArchived && (
          activeAgendas.length === 0 ? (
            <p>Активных повесток нет — посмотрите архив или создайте новую.</p>
          ) : hasSplit ? (
            <>
              <h3 className="ra-group-title">Предстоящие</h3>
              {renderAgendaRows(upcomingAgendas, !hadInitialAgendas)}
              <h3 className="ra-group-title">Прошедшие</h3>
              {renderAgendaRows(pastAgendas, false)}
            </>
          ) : upcomingAgendas.length > 0 ? (
            renderAgendaRows(upcomingAgendas, !hadInitialAgendas)
          ) : (
            <>
              <h3 className="ra-group-title">Прошедшие</h3>
              {renderAgendaRows(pastAgendas, !hadInitialAgendas)}
            </>
          )
        )}
      </AgendaBox>
    </>
  )
}

function SourcePicker({
  added,
  sources,
  onAdd,
}: {
  added: AgendaItem[]
  sources: AgendaSource[]
  onAdd: (source: AgendaSource) => void
}) {
  const [search, setSearch] = useState('')
  const existing = new Set(added.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
  const query = search.trim().toLocaleLowerCase('ru')
  const results = sources.filter((source) =>
    `${source.title} ${source.meeting}`.toLocaleLowerCase('ru').includes(query),
  )

  return (
    <div className="ra-picker">
      <SearchField
        label="Поиск по теме или встрече"
        value={search}
        onValueChange={setSearch}
      />
      {results.length === 0 && <p>Подходящих вопросов или поручений нет.</p>}
      <ul className="ra-list">
        {results.map((source) => {
          const alreadyAdded = existing.has(sourceKey(source.ref))
          return (
            <li key={sourceKey(source.ref)}>
              <div>
                <strong>{source.title}</strong>
                <span>
                  {source.ref.kind === 'question' ? 'Вопрос' : 'Поручение'} · {source.meeting}
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                className="ra-alt"
                disabled={alreadyAdded}
                onClick={() => onAdd(source)}
                aria-label={alreadyAdded ? `Добавлено: ${source.title}` : `Добавить: ${source.title}`}
              >
                {alreadyAdded ? 'Добавлено' : 'Добавить'}
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function suggestFromLocalSources(command: AgendaSuggestCommand, available: AgendaSource[]): AgendaSuggestion {
  const excluded = new Set((command.excludeRefs ?? []).map((ref) => sourceKey(ref)))
  const candidates = available.filter((src) => !excluded.has(sourceKey(src.ref)))
  const budget = Math.max(5, Math.min(480, Math.floor(command.budgetMinutes)))
  const maxFit = Math.max(1, Math.floor(budget / 2))
  const target = Math.min(candidates.length, maxFit, budget >= 15 ? Math.floor(budget / 5) : Math.floor(budget / 3))
  const starters: readonly [string, string][] = [
    ['Статус текущих задач', 'Синхронизация команды по текущим приоритетам.'],
    ['Планы и риски на неделю', 'Выявление возможных блокеров и договорённости.'],
    ['Открытые вопросы и следующие шаги', 'Фиксация решений и ответственных.'],
  ]
  const count = target > 0 ? target : Math.min(starters.length, maxFit, budget < 9 ? 2 : 3)
  const base = Math.max(2, Math.floor(budget / count))
  const rem = Math.max(0, budget - base * count)
  const items = target > 0
    ? candidates.slice(0, count).map((src, i) => ({
        title: src.title,
        lead: src.lead,
        minutes: base + (i < rem ? 1 : 0),
        ref: src.ref,
        reason: src.ref.kind === 'question' ? 'Открытый вопрос команды.' : 'Открытое поручение команды.',
      }))
    : starters.slice(0, count).map(([title, reason], i) => ({
        title,
        lead: '',
        minutes: base + (i < rem ? 1 : 0),
        ref: null,
        reason,
      }))
  return {
    title: command.title?.trim() || `Повестка на ${formatDate(command.date)}`,
    items,
    mode: command.mode === 'live' ? 'fallback' : 'manual',
    ...(command.mode === 'live' ? { fallbackReason: 'В локальном режиме черновик собран по типовой структуре встречи.' } : {}),
  }
}

type TopicEditorProps = {
  autoFocus: boolean
  item: AgendaItem
  index: number
  count: number
  reason?: string
  sourceHref?: string
  teamLeads?: string[]
  meetingNames: Map<string, string>
  update: (patch: Partial<AgendaItem>) => void
  move: (delta: -1 | 1) => void
  remove: () => void
}

function TopicEditor({ autoFocus, item, index, count, reason, teamLeads, meetingNames, sourceHref, update, move, remove }: TopicEditorProps) {
  const title = item.title.trim() || `Тема ${index + 1}`
  return (
    <AgendaTopicItem className="ra-topic">
      <span className="ra-number" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="ra-topic-fields">
        <TextField
          autoFocus={autoFocus}
          label="Тема" required
          value={item.title}
          onValueChange={(title) => update({ title })}
        />
        {item.ref && (
          <span className="ra-source">
            Из встречи «{meetingNames.get(item.ref.meetingId) ?? item.ref.meetingId}» ·{' '}
            {item.ref.kind === 'question' ? 'вопрос' : 'поручение'}{' '}
            {sourceHref && <a href={routeHref(sourceHref)} target="_blank" rel="noreferrer">Открыть исходную реплику</a>}
          </span>
        )}
        {reason && (
          <span className="ra-source ra-reason">
            {reason}
          </span>
        )}
        <TextField
          label="Ведущий"
          value={item.lead} placeholder="Не назначен"
          onValueChange={(lead) => update({ lead })}
        />
        {teamLeads && teamLeads.length > 0 && (
          <div className="ra-lead-chips" role="group" aria-label={`Выбрать ведущего для темы ${index + 1}`}>
            {teamLeads.map((name) => {
              const selected = item.lead.trim().toLocaleLowerCase('ru') === name.toLocaleLowerCase('ru')
              return (
                <ButtonBase
                  key={name}
                  type="button"
                  className="ra-lead-chip"
                  aria-pressed={selected}
                  onClick={() => update({ lead: selected ? '' : name })}
                >
                  {name}
                </ButtonBase>
              )
            })}
          </div>
        )}
        <TextField
          label="Минуты" inputMode="numeric" required
          value={item.minutes}
          onValueChange={(minutes) => update({ minutes })}
        />
      </div>
      <div className="ra-topic-actions">
        <Button
          type="button"
          variant="secondary"
          className="ra-alt"
          onClick={() => move(-1)}
          disabled={index === 0}
          aria-label={`Выше: ${title}`}
        >
          ↑ <span>Выше</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="ra-alt"
          onClick={() => move(1)}
          disabled={index === count - 1}
          aria-label={`Ниже: ${title}`}
        >
          ↓ <span>Ниже</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="ra-alt ra-delete"
          onClick={remove}
          aria-label={`Удалить: ${title}`}
        >
          Удалить
        </Button>
      </div>
    </AgendaTopicItem>
  )
}

function AgendaEditor({ initial, host }: { initial: Agenda; host?: AgendaHostContext }) {
  const services = host?.services
  const aiParseEnabled = host?.aiParseEnabled ?? true
  const [agenda, setAgenda] = useState(initial)
  const [sourceLinks, setSourceLinks] = useState(new Map<string, string>())
  const [sourceError, setSourceError] = useState(false)
  const [sourceAttempt, setSourceAttempt] = useState(0)
  const [sources, setSources] = useState<AgendaSource[] | null>(() => (services ? null : defaultSources))
  const needsPrefill = sources === null && (Boolean(host?.questionId) || Boolean(host?.taskId))
  const pendingQuestion = useRef(host?.questionId)
  const pendingTask = useRef(host?.taskId)
  const [teamLeads, setTeamLeads] = useState<string[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [meetingNames, setMeetingNames] = useState<Map<string, string>>(() =>
    services ? new Map() : defaultMeetingNames,
  )
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [busy, setBusy] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const [suggestNotice, setSuggestNotice] = useState('')
  const [suggestError, setSuggestError] = useState('')
  const [itemReasons, setItemReasons] = useState<Record<string, string>>({})
  const [picker, setPicker] = useState(false)
  const [preview, setPreview] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')
  const [manualTopic, setManualTopic] = useState<string>()
  const previewRef = useRef<HTMLTextAreaElement>(null)
  const total = totalMinutes(agenda.items)
  const budget = isPositiveMinutes(agenda.budgetMinutes) ? Number(agenda.budgetMinutes) : 0
  const over = budget > 0 ? Math.max(total - budget, 0) : 0
  const text = agendaText(agenda)

  useEffect(() => {
    if (!services) return
    let active = true
    let latest = 0
    async function loadSources() {
      const generation = ++latest
      setSourceError(false)
      try {
        const [meetings, tasks, questions] = await Promise.all([
          services!.listMeetings(),
          services!.listTasks(),
          services!.listQuestions(),
        ])
        if (!active || generation !== latest) return
        const links = new Map<string, string>()
        for (const [kind, items] of [['task', tasks], ['question', questions]] as const) {
          for (const item of items) {
            if (item.source?.meetingId !== item.meetingId || !item.source.segmentId) continue
            const path = `/sources/${encodeURIComponent(item.meetingId)}/segments/${encodeURIComponent(item.source.segmentId)}`
            const revision = item.sourceRevisionId ? `?revisionId=${encodeURIComponent(item.sourceRevisionId)}` : ''
            links.set(sourceKey({ kind, meetingId: item.meetingId, id: item.id }), path + revision)
          }
        }
        setSourceLinks(links)
        setMeetingNames(new Map(meetings.map((m) => [m.id, m.title])))
        const available = listAgendaSources({
          meetings,
          questions,
          tasks: tasks.map((t) => ({ ...t, assignee: t.assignee ?? null })),
        })
        setSources(available)
        if (pendingQuestion.current) {
          const question = linkedQuestion(available, pendingQuestion.current)
          pendingQuestion.current = null
          if (question) addTopic(question)
          else setError('Вопрос уже закрыт или недоступен. Выберите другую тему.')
        }
        if (pendingTask.current) {
          const task = linkedTask(available, pendingTask.current)
          pendingTask.current = null
          if (task) addTopic(task)
          else setError('Поручение уже закрыто или недоступно. Выберите другую тему.')
        }
      } catch {
        if (active && generation === latest) setSourceError(true)
      }
    }
    void loadSources()
    const unsubs = [
      services.subscribe?.('run', () => void loadSources()),
      services.subscribe?.('task', () => void loadSources()),
      services.subscribe?.('question', () => void loadSources()),
    ]
    return () => {
      active = false
      unsubs.forEach((fn) => fn?.())
    }
  }, [services, sourceAttempt])

  useEffect(() => {
    if (!host?.teamMode) return
    let active = true
    void apiJson<{ members?: { name?: string }[] }>('/team/members')
      .then((data) => {
        if (!active || !Array.isArray(data?.members)) return
        const names = [...new Set(data.members.map((m) => (m?.name ?? '').trim()).filter(Boolean))]
        setTeamLeads(names)
      })
      .catch(() => {
        // Team member suggestions are optional; free-text lead input always remains available.
      })
    return () => {
      active = false
    }
  }, [host?.teamMode])

  function update(patch: Partial<Agenda>) {
    setStatus('')
    setCopyStatus('')
    setSuggestError('')
    setAgenda((current) => ({ ...current, ...patch }))
  }

  function updateItems(change: (items: AgendaItem[]) => AgendaItem[]) {
    setStatus('')
    setCopyStatus('')
    setSuggestError('')
    setAgenda((current) => ({ ...current, items: change(current.items) }))
  }

  function addTopic(source?: AgendaSource) {
    const item: AgendaItem = {
      id: crypto.randomUUID(),
      title: source?.title ?? '',
      lead: source?.lead ?? '',
      minutes: '5',
      ref: source?.ref ?? null,
    }
    if (!source) setManualTopic(item.id)
    const ref = item.ref
    updateItems((items) =>
      ref && items.some((other) => other.ref && sourceKey(other.ref) === sourceKey(ref))
        ? items
        : [...items, item],
    )
  }

  async function suggestDraft() {
    if (busy || suggesting || needsPrefill || !isPositiveMinutes(agenda.budgetMinutes)) return
    const currentBudget = Number(agenda.budgetMinutes)
    const hasItems = agenda.items.length > 0
    const remaining = hasItems ? currentBudget - total : currentBudget
    setSuggestNotice('')
    setSuggestError('')
    setStatus('')
    setCopyStatus('')
    if (remaining < 5) {
      setSuggestNotice(
        hasItems
          ? 'Для новых тем осталось меньше 5 минут — увеличьте бюджет или удалите лишние темы.'
          : 'Для подбора черновика укажите бюджет не меньше 5 минут.',
      )
      return
    }
    const excludeRefs = agenda.items.flatMap((item) =>
      item.ref ? [{ kind: item.ref.kind, id: item.ref.id, meetingId: item.ref.meetingId }] : [],
    )
    const command: AgendaSuggestCommand = {
      budgetMinutes: Math.min(remaining, 480),
      date: /^\d{4}-\d{2}-\d{2}$/.test(agenda.date) ? agenda.date : dateToday(),
      title: agenda.title.trim().slice(0, 300),
      mode: aiParseEnabled ? 'live' : 'manual',
      excludeRefs,
    }
    setSuggesting(true)
    try {
      const suggestion = services?.suggestAgenda
        ? await services.suggestAgenda(command)
        : suggestFromLocalSources(command, sources ?? defaultSources)
      const seen = new Set(agenda.items.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
      const prepared: { item: AgendaItem; reason: string }[] = []
      for (const suggested of suggestion.items) {
        if (suggested.ref) {
          const key = sourceKey(suggested.ref)
          if (seen.has(key)) continue
          seen.add(key)
        }
        prepared.push({
          item: {
            id: crypto.randomUUID(),
            title: suggested.title,
            lead: suggested.lead ?? '',
            minutes: String(suggested.minutes),
            ref: suggested.ref ?? null,
          },
          reason: suggested.reason || '',
        })
      }
      const addedItems = prepared.map((entry) => entry.item)
      const nextReasons = Object.fromEntries(
        prepared.filter((entry) => entry.reason).map((entry) => [entry.item.id, entry.reason]),
      )
      setAgenda((current) => {
        const currentRefs = new Set(current.items.flatMap((item) => (item.ref ? [sourceKey(item.ref)] : [])))
        const uniqueAdded = addedItems.filter((item) => !item.ref || !currentRefs.has(sourceKey(item.ref)))
        return {
          ...current,
          title: current.title.trim() ? current.title : suggestion.title,
          items: uniqueAdded.length ? [...current.items, ...uniqueAdded] : current.items,
        }
      })
      if (Object.keys(nextReasons).length) {
        setItemReasons((prev) => ({ ...prev, ...nextReasons }))
      }
      if (!addedItems.length) {
        setSuggestNotice('Подходящих новых тем для добавления не осталось.')
      } else if (suggestion.mode === 'fallback') {
        setSuggestNotice(
          suggestion.fallbackReason || 'Авторазбор временно недоступен — черновик повестки собран по приоритетам команды.',
        )
      } else if (suggestion.mode === 'manual') {
        setSuggestNotice(
          aiParseEnabled
            ? 'Черновик повестки собран по приоритетам команды — проверьте и сохраните.'
            : 'Черновик собран по приоритету задач и вопросов (авторазбор отключён).',
        )
      } else {
        setSuggestNotice('Черновик повестки предложен по открытым задачам и вопросам — проверьте и сохраните.')
      }
    } catch (err) {
      setSuggestError(err instanceof Error && err.message ? err.message : 'Не удалось собрать черновик повестки.')
    } finally {
      setSuggesting(false)
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || needsPrefill || conflict) return
    const validation = validationError(agenda)
    setStatus('')
    setError(validation)
    if (validation) return
    setBusy(true)
    try {
      const saved = services
        ? await services.saveAgenda(agenda, agenda.revision)
        : await saveLocalAgenda(agenda, agenda.revision)
      setAgenda(saved)
      if (host?.cache) {
        if (host.cache.agendas) {
          const existing = host.cache.agendas.some((item) => item.id === saved.id)
          host.cache.agendas = existing
            ? host.cache.agendas.map((item) => (item.id === saved.id ? saved : item))
            : [saved, ...host.cache.agendas]
        }
        host.cache.loadedAt = undefined
      }
      setItemReasons({})
      setSuggestNotice('')
      setSuggestError('')
      if (initial.revision === 0) history.replaceState(null, '', agendaLocation(saved.id))
      setConflict(false)
      setStatus('Повестка сохранена.')
    } catch (err) {
      setConflict(err instanceof AgendaConflict)
      setError(err instanceof AgendaConflict ? err.message : 'Не удалось сохранить повестку.')
    } finally {
      setBusy(false)
    }
  }

  async function reloadSaved() {
    setBusy(true)
    try {
      const saved = services
        ? await services.getAgenda(agenda.id)
        : await getLocalAgenda(agenda.teamId, agenda.id)
      if (!saved) throw new Error('Missing agenda')
      setAgenda(saved)
      if (host?.cache) {
        if (host.cache.agendas) {
          const existing = host.cache.agendas.some((item) => item.id === saved.id)
          host.cache.agendas = existing
            ? host.cache.agendas.map((item) => (item.id === saved.id ? saved : item))
            : [saved, ...host.cache.agendas]
        }
        host.cache.loadedAt = undefined
      }
      setItemReasons({})
      setSuggestNotice('')
      setSuggestError('')
      setConflict(false)
      setError('')
      setCopyStatus('')
      setStatus('Загружена сохранённая версия.')
    } catch {
      setError('Не удалось загрузить сохранённую версию. Правки остались на экране.')
    } finally {
      setBusy(false)
    }
  }

  async function toggleArchive() {
    if (busy || agenda.revision === 0) return
    setBusy(true)
    setError('')
    setStatus('')
    const nextArchived = !agenda.archived
    try {
      const updated = services?.patchAgenda
        ? await services.patchAgenda(agenda.id, { archived: nextArchived })
        : await patchLocalAgenda(agenda.teamId, agenda.id, { archived: nextArchived })
      setAgenda(updated)
      if (host?.cache) {
        if (host.cache.agendas) {
          host.cache.agendas = host.cache.agendas.map((item) => (item.id === updated.id ? updated : item))
        }
        host.cache.loadedAt = undefined
      }
      setStatus(nextArchived ? 'Повестка перенесена в архив.' : 'Повестка восстановлена из архива.')
    } catch {
      setError('Не удалось обновить статус архива повестки.')
    } finally {
      setBusy(false)
    }
  }

  async function removeAgenda() {
    if (busy || agenda.revision === 0) return
    setBusy(true)
    setError('')
    try {
      if (services?.deleteAgenda) {
        await services.deleteAgenda(agenda.id)
      } else {
        await deleteLocalAgenda(agenda.teamId, agenda.id)
      }
      if (host?.cache) {
        if (host.cache.agendas) {
          host.cache.agendas = host.cache.agendas.filter((item) => item.id !== agenda.id)
        }
        host.cache.loadedAt = undefined
      }
      setConfirmDelete(false)
      if (host?.navigate) {
        host.navigate('/agendas')
      } else {
        location.assign(routeHref('/agendas'))
      }
    } catch {
      setError('Не удалось удалить повестку.')
      setConfirmDelete(false)
    } finally {
      setBusy(false)
    }
  }

  function startMeetingFromAgenda() {
    if (!host?.navigate) return
    const params = new URLSearchParams()
    params.set('agendaId', agenda.id)
    if (agenda.title.trim()) params.set('title', agenda.title.trim())
    if (/^\d{4}-\d{2}-\d{2}$/.test(agenda.date)) params.set('date', agenda.date)
    const leads = [...new Set(agenda.items.map((item) => item.lead.trim()).filter(Boolean))]
    if (leads.length) params.set('participants', leads.join(', '))
    host.navigate(`/meetings?${params.toString()}`)
  }

  async function copy() {
    const validation = validationError(agenda)
    if (validation) {
      setCopyStatus(validation)
      return
    }
    try {
      await navigator.clipboard.writeText(text)
      setCopyStatus('Повестка скопирована.')
    } catch {
      setPreview(true)
      setCopyStatus('Выделите текст повестки и нажмите ⌘C или Ctrl+C.')
      requestAnimationFrame(() => {
        previewRef.current?.focus()
        previewRef.current?.select()
      })
    }
  }

  return (
    <>
      <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>
        ← Все повестки
      </SpaLink>
      <h1>Повестка встречи</h1>
      <AgendaHero className="ra-hero">
        <h2>{agenda.title.trim() || 'Новая повестка'}</h2>
        <p>
          {formatDate(agenda.date)} · Тем: {agenda.items.length} · {total} мин
        </p>
        <div className="ra-wave" aria-hidden="true">
          {[14, 23, 16, 29, 48, 34, 57, 78, 60, 39, 68, 87, 67, 45, 28, 54, 35, 18, 30, 15].map(
            (height, index) => (
              <i key={index} style={{ height: `${height}%` }} />
            ),
          )}
        </div>
      </AgendaHero>
      <form noValidate onSubmit={(e) => void save(e)} className="ra-grid">
        <div className="ra-stack">
          <fieldset className="ra-box" disabled={busy}>
            <legend>Данные встречи</legend>
            <div className="ra-meta-fields">
              <TextField
                label="Название" required
                value={agenda.title}
                onValueChange={(title) => update({ title })}
              />
              <DatePicker
                label="Дата"
                required
                disabled={busy}
                clearable={false}
                value={agenda.date}
                onChange={(date) => { if (date) update({ date }) }}
              />
              <TextField
                label="Бюджет, мин" inputMode="numeric" required
                value={agenda.budgetMinutes}
                onValueChange={(budgetMinutes) => update({ budgetMinutes })}
              />
            </div>
          </fieldset>
          <fieldset className="ra-box" disabled={busy}>
            <legend>Порядок обсуждения</legend>
            {(needsPrefill || picker) && sources === null && !sourceError && (
              <div role="status" className="ra-skeleton-stack" aria-busy="true">
                <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
                <span className="ra-sr-only">Загружаем вопросы и поручения…</span>
              </div>
            )}
            {!needsPrefill && agenda.items.length === 0 && (
              <p>Начните со своей темы, открытого вопроса или поручения с прошлой встречи.</p>
            )}
            <ol className="ra-topics">
              {agenda.items.map((item, index) => (
                <TopicEditor
                  key={item.id}
                  autoFocus={manualTopic === item.id}
                  item={item}
                  index={index}
                  count={agenda.items.length}
                  reason={itemReasons[item.id]}
                  teamLeads={teamLeads}
                  meetingNames={meetingNames}
                  sourceHref={item.ref ? sourceLinks.get(sourceKey(item.ref)) : undefined}
                  update={(patch) =>
                    updateItems((items) =>
                      items.map((topic) => (topic.id === item.id ? { ...topic, ...patch } : topic)),
                    )
                  }
                  move={(delta) => updateItems((items) => moveTopic(items, item.id, delta))}
                  remove={() => {
                    updateItems((items) => items.filter((topic) => topic.id !== item.id))
                    setItemReasons((prev) => {
                      if (!Object.hasOwn(prev, item.id)) return prev
                      const next = { ...prev }
                      delete next[item.id]
                      return next
                    })
                  }}
                />
              ))}
            </ol>
            <div className="ra-actions">
              <Button type="button" variant="secondary" className="ra-alt" onClick={() => addTopic()}>
                Добавить свою тему
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="ra-alt"
                aria-expanded={picker}
                onClick={() => setPicker(!picker)}
              >
                {picker ? 'Скрыть прошлые встречи' : 'Выбрать из прошлых встреч'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="ra-alt"
                loading={suggesting}
                disabled={busy || suggesting || needsPrefill || !isPositiveMinutes(agenda.budgetMinutes)}
                onClick={() => void suggestDraft()}
              >
                Собрать черновик повестки
              </Button>
            </div>
            {suggestNotice && <p className="ra-suggest-note" role="status">{suggestNotice}</p>}
            {suggestError && <p className="ra-suggest-note" role="alert">{suggestError}</p>}
            {(picker || needsPrefill) && sourceError && <p role="alert">Не удалось загрузить вопросы и поручения.{' '}
              <Button type="button" variant="secondary" className="ra-alt" onClick={() => setSourceAttempt((attempt) => attempt + 1)}>Повторить</Button>
            </p>}
            {picker && sources && <SourcePicker added={agenda.items} sources={sources} onAdd={addTopic} />}
          </fieldset>
        </div>
        <AgendaSummaryAside className="ra-box ra-summary" aria-label="Бюджет времени и действия">
          <h2>Бюджет времени</h2>
          <p className="ra-budget">
            <strong>{total}</strong> / {budget || '—'} мин
          </p>
          <ProgressBar
            hideLabel
            height={14}
            tone={over ? 'amber' : 'pine'}
            aria-label="Использованное время"
            valueText={`${total} из ${budget || '—'} мин`}
            value={budget ? Math.min(total, budget) : 0}
            max={budget || 1}
          />
          <p className={over ? 'ra-balance ra-over' : 'ra-balance'} role="status">
            {!budget ? 'Укажите бюджет времени' : over ? `Превышение на ${over} мин` : `Осталось ${budget - total} мин`}
          </p>
          <div className="ra-summary-actions">
            <Button type="submit" className="ra-button" loading={busy && !conflict} disabled={busy || conflict || needsPrefill}>
              Сохранить повестку
            </Button>
            {agenda.revision > 0 && host?.navigate && (
              <Button type="button" variant="secondary" className="ra-alt" disabled={busy} onClick={startMeetingFromAgenda}>
                Провести встречу по повестке
              </Button>
            )}
            <Button type="button" variant="secondary" className="ra-alt" disabled={needsPrefill} onClick={() => void copy()}>
              Скопировать повестку
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="ra-text-button"
              aria-expanded={preview}
              aria-controls="ra-preview"
              onClick={() => setPreview(!preview)}
            >
              {preview ? 'Скрыть предпросмотр' : 'Показать предпросмотр'}
            </Button>
            {agenda.revision > 0 && (
              <>
                <div className="ra-summary-divider" aria-hidden="true" />
                <Button type="button" variant="secondary" className="ra-alt" disabled={busy} onClick={() => void toggleArchive()}>
                  {agenda.archived ? 'Восстановить из архива' : 'В архив'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="ra-alt ra-danger-btn"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                >
                  Удалить повестку
                </Button>
              </>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {conflict && (
            <Button type="button" variant="secondary" className="ra-alt" onClick={() => void reloadSaved()} disabled={busy}>
              Загрузить сохранённую версию
            </Button>
          )}
          {status && <p role="status">{status}</p>}
          {copyStatus && <p role="status">{copyStatus}</p>}
          <div id="ra-preview" hidden={!preview}>
            <TextArea label="Текст повестки" ref={previewRef} autosize={false} rows={10} value={text} readOnly />
          </div>
        </AgendaSummaryAside>
      </form>
      {confirmDelete && (
        <Dialog
          open
          role="alertdialog"
          onClose={() => setConfirmDelete(false)}
          title={`Удалить повестку «${agenda.title.trim() || 'Без названия'}»?`}
          description="Повестка будет удалена без возможности восстановления."
          footer={
            <>
              <Button data-autofocus type="button" variant="secondary" disabled={busy} onClick={() => setConfirmDelete(false)}>
                Отмена
              </Button>
              <Button type="button" variant="danger" loading={busy} onClick={() => void removeAgenda()}>
                Удалить
              </Button>
            </>
          }
        >
          <></>
        </Dialog>
      )}
    </>
  )
}

function OpenAgenda({ id, host }: { id: string; host?: AgendaHostContext }) {
  const services = host?.services
  const cache = host?.cache
  const cachedRef = useRef<Agenda | null>(cache?.agendas?.find((item) => item.id === id) ?? null)
  const [agenda, setAgenda] = useState<Agenda | null>(() => cachedRef.current)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const promise = services ? services.getAgenda(id) : getLocalAgenda(board.teamId, id)
    promise
      .then((saved) => {
        if (!active) return
        if (saved) {
          if (cache?.agendas) {
            cache.agendas = cache.agendas.map((item) => (item.id === saved.id ? saved : item))
          }
          if (!cachedRef.current) setAgenda(saved)
        } else if (!cachedRef.current) {
          setError('Эта повестка не найдена.')
        }
      })
      .catch(() => {
        if (active && !cachedRef.current) setError('Не удалось открыть повестку.')
      })
    return () => {
      active = false
    }
  }, [cache, id, services])

  if (agenda) return <AgendaEditor initial={agenda} host={host} />
  if (error) {
    return (
      <>
        <h1>Повестка встречи</h1>
        <p role="alert">{error}</p>
        <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>
          ← Все повестки
        </SpaLink>
      </>
    )
  }
  return (
    <>
      <SpaLink className="ra-back" href="/agendas" navigate={host?.navigate}>
        ← Все повестки
      </SpaLink>
      <div role="status" className="ra-box ra-skeleton-stack" aria-busy="true">
        <AgendaSkeletonBar className="ra-skeleton ra-skel-title" />
        <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
        <AgendaSkeletonBar className="ra-skeleton ra-skel-row" />
        <span className="ra-sr-only">Загружаем повестку…</span>
      </div>
    </>
  )
}

function NewAgenda({ host }: { host?: AgendaHostContext }) {
  const [initial] = useState(newAgenda)
  return <AgendaEditor initial={initial} host={host} />
}

export default function AgendaScreen({ id, host }: { id?: string; host?: AgendaHostContext }) {
  return (
    <Layout embedded={host?.embedded}>
      {id === 'new' ? (
        <NewAgenda key={`${host?.questionId ?? ''}:${host?.taskId ?? ''}`} host={host} />
      ) : id ? (
        <OpenAgenda key={id} id={id} host={host} />
      ) : (
        <AgendaList host={host} />
      )}
    </Layout>
  )
}
