import styled from '@emotion/styled'
import { resolveTheme, shimmerKeyframes, workspaceColors } from '../../../theme'

export const SkeletonHead = styled.div`
  display: grid;
  gap: 8px;
  margin-bottom: 8px;
`

export const SkeletonEyebrow = styled.p`
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.12em;
  line-height: 1.4;
  text-transform: uppercase;
  color: ${({ theme }) => resolveTheme(theme).muted};
`

export const SkeletonHeading = styled.p`
  margin: 0;
  font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
  line-height: 1.12;
  letter-spacing: -0.045em;
  font-weight: 700;
  color: ${({ theme }) => resolveTheme(theme).ink};
`

export const SkeletonSubtitle = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => resolveTheme(theme).muted};
`

export const SkeletonGrid = styled.div<{ $columns?: number; $asymmetric?: boolean }>`
  display: grid;
  grid-template-columns: ${({ $columns, $asymmetric }) =>
    $asymmetric
      ? 'minmax(0, 1.35fr) minmax(260px, 0.85fr)'
      : $columns === 3
        ? 'repeat(3, minmax(0, 1fr))'
        : 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))'};
  gap: 16px;
  align-items: start;
  @media (max-width: 920px) { grid-template-columns: minmax(0, 1fr); }
`

export const SkeletonStack = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;
`

export const SkeletonLane = styled.div`
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  background: ${workspaceColors.surface.skeleton};
  border: 1px solid rgba(16, 63, 54, 0.08);
`

export const SkeletonCardBox = styled.div`
  display: grid;
  gap: 10px;
  padding: 16px;
  border-radius: 13px;
  background: ${workspaceColors.surface.white};
  border: 1px solid rgba(16, 63, 54, 0.08);
`

export const SkeletonBar = styled.div<{ $width?: string; $height?: string; $radius?: string }>`
  width: ${({ $width }) => $width ?? '100%'};
  height: ${({ $height }) => $height ?? '16px'};
  border-radius: ${({ $radius }) => $radius ?? '10px'};
  background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  @media (prefers-reduced-motion: reduce) { animation: none !important; }
`

export const LoadingLabel = styled.p`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`
