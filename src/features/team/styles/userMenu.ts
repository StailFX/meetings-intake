import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { replicaTheme as theme, workspaceColors } from '../../../theme'

const menuPop = keyframes`
  from { opacity: 0; transform: translateY(-4px) scale(0.98); }
  to { opacity: 1; transform: none; }
`

export const Profile = styled.div`
  position: relative;
  min-width: 0;
  > button {
    color: inherit;
    background: transparent;
    border: 0;
    cursor: pointer;
    font: inherit;
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: min(44vw, 300px);
    min-height: 44px;
    padding: 4px 8px;
    border-radius: 12px;
    transition: background-color 180ms ease;
  }
  > button:hover, > button[aria-expanded=true] { background: rgba(99, 144, 116, .14); }
  > button span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; }
  > button svg { flex: none; transition: transform 180ms ease; }
  > button[aria-expanded=true] svg { transform: rotate(180deg); }
  > button .rs-avatar { display: inline-flex; }
  > div {
    position: absolute;
    z-index: ${tokens.z.popover};
    right: 0;
    top: 100%;
    margin-top: 4px;
    background: white;
    color: ${workspaceColors.ink.pineMenu};
    padding: 14px;
    width: min(272px, 84vw);
    display: grid;
    gap: 10px;
    overflow-wrap: anywhere;
    border-radius: 16px;
    border: 1px solid rgba(16, 63, 54, 0.1);
    box-shadow: 0 12px 32px rgba(16, 46, 40, 0.18);
    transform-origin: top right;
  }
  @media (prefers-reduced-motion: no-preference) {
    > div { animation: ${menuPop} 180ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards; }
  }
  .um-head { display: grid; gap: 2px; padding-bottom: 8px; border-bottom: 1px solid ${theme.border}; }
  .um-head strong { font-size: 14px; line-height: 1.3; }
  .um-sub { font-size: 12.5px; color: ${theme.muted}; }
  .um-section { display: grid; gap: 4px; padding-bottom: 8px; border-bottom: 1px solid ${theme.border}; }
  .um-label {
    font-size: 11px;
    font-weight: 650;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: ${theme.muted};
    padding: 0 6px 2px;
  }
  .um-team-btn, .um-action-btn {
    width: 100%;
    justify-content: space-between;
    text-align: left;
    min-height: 36px;
    padding: 6px 8px;
    border-radius: 10px;
    font-size: 13.5px;
    color: ${workspaceColors.ink.pineMenu};
    background: transparent;
  }
  .um-team-btn:hover:not(:disabled), .um-action-btn:hover:not(:disabled) { background: ${workspaceColors.surface.hover}; }
  .um-team-btn[aria-current='true'] { background: ${workspaceColors.surface.chipHover}; font-weight: 600; }
  .um-team-name { display: grid; gap: 1px; min-width: 0; }
  .um-team-role { font-size: 11.5px; font-weight: 400; color: ${theme.muted}; }
  .um-check { color: ${theme.pine}; font-weight: 700; flex: none; }
  .um-actions { display: grid; gap: 4px; }
`
