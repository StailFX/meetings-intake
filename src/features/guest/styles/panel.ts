import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { replicaTheme as theme, workspaceColors } from '../../../theme'

export const Panel = styled.section`
  box-sizing: border-box;
  background: white;
  color: ${theme.ink};
  font: 15px/1.5 Inter, system-ui, sans-serif;
  padding: 24px;
  border-radius: 16px;
  border: 1px solid ${theme.border};
  box-shadow: ${theme.shadows.card};
  overflow-wrap: anywhere;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  form, article { display: grid; gap: 16px; min-width: 0; align-items: center; }
  article {
    border-top: 1px solid ${theme.border};
    padding-top: 20px;
    grid-template-columns: minmax(0, 1fr) 188px 104px;
  }
  article > div:first-of-type { display: grid; gap: 2px; min-width: 0; }
  article > div:first-of-type span { font-size: 13px; color: ${theme.muted}; }
  article > p { color: ${theme.muted}; font-size: 14px; grid-column: 2 / -1; }
  article > button {
    color: ${theme.red};
    background: transparent;
    border-color: ${workspaceColors.status.danger.borderAlt};
    box-shadow: none;
  }
  article > button:hover:not(:disabled) { background: ${workspaceColors.status.danger.softBg}; color: ${workspaceColors.status.danger.deep}; border-color: ${workspaceColors.status.danger.border}; }
  h1, h2, p { margin: 0; }
  h2 { font-size: 20px; letter-spacing: -0.03em; line-height: 1.25; }
  [role=alert] { color: ${workspaceColors.status.danger.text}; }
  @media (max-width: 680px) {
    padding: 16px;
    gap: 16px;
    && input { font-size: 16px; }
    article { grid-template-columns: minmax(0, 1fr) auto; gap: 12px; padding-top: 16px; }
    article > div:first-of-type, article > p { grid-column: 1 / -1; }
    article > button { padding-inline: 12px; }
  }
`

export const accessEnter = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
`

export const accessSwap = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
`

export const progressSlide = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(100px); }
`
