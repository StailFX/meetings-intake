import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { replicaTheme as theme } from '../theme'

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
    border-color: #e9cbc8;
    box-shadow: none;
  }
  article > button:hover:not(:disabled) { background: #fff3f1; color: #832e26; border-color: #d6968a; }
  h1, h2, p { margin: 0; }
  h2 { font-size: 20px; letter-spacing: -0.03em; line-height: 1.25; }
  [role=alert] { color: #a52922; }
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

export const ProgressBackdrop = styled.div<{ $dark: boolean; $overlay?: boolean; $leaving?: boolean }>`
  position: ${({ $overlay }) => ($overlay ? 'fixed' : 'relative')};
  inset: ${({ $overlay }) => ($overlay ? '0' : 'auto')};
  z-index: ${({ $overlay }) => ($overlay ? '9999' : 'auto')};
  min-height: 100vh;
  min-height: 100svh;
  display: grid;
  place-items: center;
  padding: 24px;
  box-sizing: border-box;
  font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  background: ${({ $dark }) =>
    $dark
      ? 'radial-gradient(ellipse at 86% 28%, #1d5a48 0%, transparent 48%), radial-gradient(ellipse at 12% 105%, #185044 0%, transparent 47%), linear-gradient(118deg, #082b25 20%, #092e27 68%, #08231f)'
      : '#f4f6f0'};
  color: ${({ $dark }) => ($dark ? '#ffffff' : '#172e29')};
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
  transition: opacity 520ms cubic-bezier(0.22, 0.61, 0.26, 1);
  @media (prefers-reduced-motion: reduce) { transition: none; }
`

export const ProgressCard = styled.div<{ $leaving?: boolean }>`
  display: grid;
  justify-items: center;
  gap: 18px;
  text-align: center;
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  transform: ${({ $leaving }) => ($leaving ? 'scale(0.97)' : 'none')};
  transition: opacity 360ms ease-out, transform 420ms cubic-bezier(0.22, 0.61, 0.26, 1);
  @media (prefers-reduced-motion: reduce) { transition: none; transform: none; }
`

export const ProgressBrand = styled.div<{ $dark: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-size: 24px;
  font-weight: 720;
  line-height: 1.1;
  letter-spacing: -0.045em;
  svg {
    box-shadow: ${({ $dark }) =>
      $dark ? '0 8px 24px -8px rgba(216, 246, 162, 0.4)' : '0 8px 24px -8px rgba(16, 63, 54, 0.28)'};
  }
`

export const ProgressTrack = styled.div<{ $dark: boolean }>`
  width: 148px;
  height: 3px;
  border-radius: 999px;
  overflow: hidden;
  background: ${({ $dark }) => ($dark ? 'rgba(216, 246, 162, 0.18)' : 'rgba(16, 63, 54, 0.12)')};
`

export const ProgressBar = styled.div<{ $dark: boolean }>`
  width: 48px;
  height: 100%;
  border-radius: 999px;
  background: ${({ $dark }) => ($dark ? '#d8f6a2' : '#103f36')};
  animation: ${progressSlide} 1.1s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  @media (prefers-reduced-motion: reduce) { animation: none; transform: none; width: 100%; opacity: 0.72; }
`

export const ProgressCaption = styled.p<{ $dark: boolean }>`
  margin: 0;
  font-size: 13.5px;
  line-height: 1.4;
  font-weight: 500;
  color: ${({ $dark }) => ($dark ? 'rgba(211, 226, 220, 0.82)' : '#526961')};
`
