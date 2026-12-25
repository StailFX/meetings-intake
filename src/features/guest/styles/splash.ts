import styled from '@emotion/styled'
import { progressSlide } from './panel'
import { guestColors, replicaTheme, workspaceColors } from '../../../theme'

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
      ? `radial-gradient(ellipse at 86% 28%, ${guestColors.stage.glowTop} 0%, transparent 48%), radial-gradient(ellipse at 12% 105%, ${guestColors.splash.glowSide} 0%, transparent 47%), linear-gradient(118deg, ${guestColors.splash.start} 20%, ${guestColors.splash.mid} 68%, ${guestColors.splash.end})`
      : replicaTheme.paper};
  color: ${({ $dark }) => ($dark ? workspaceColors.surface.white : replicaTheme.ink)};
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
  background: ${({ $dark }) => ($dark ? replicaTheme.lime : replicaTheme.pine)};
  animation: ${progressSlide} 1.1s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
  @media (prefers-reduced-motion: reduce) { animation: none; transform: none; width: 100%; opacity: 0.72; }
`

export const ProgressCaption = styled.p<{ $dark: boolean }>`
  margin: 0;
  font-size: 13.5px;
  line-height: 1.4;
  font-weight: 500;
  color: ${({ $dark }) => ($dark ? 'rgba(211, 226, 220, 0.82)' : replicaTheme.muted)};
`
