import styled from '@emotion/styled'
import { resolveTheme, shimmerKeyframes, workspaceColors } from '../../../theme'

export const DialogForm = styled.form`
  display: grid;
  gap: 12px;
  min-width: min(100%, 420px);
`

export const DialogActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
`

export const DialogQuote = styled.blockquote`
  margin: 0;
  padding: 10px 12px;
  border-radius: 10px;
  background: ${workspaceColors.surface.dialog};
  border-left: 3px solid ${workspaceColors.ink.focus};
  overflow-wrap: anywhere;
  font-size: 13px;
  color: ${workspaceColors.ink.dialog};
`

export const ModalError = styled.p`
  margin: 0;
  color: ${({ theme }) => resolveTheme(theme).red};
  font-size: 13px;
  font-weight: 560;
`

export const SourcesSkeletonCard = styled.div`
  display: grid;
  gap: 12px;
  min-height: 168px;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 24px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

export const SourcesSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none !important;
  }
`
