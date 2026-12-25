import styled from '@emotion/styled'
import { replicaTheme as theme, shimmerKeyframes, viewEnterKeyframes, workspaceColors } from '../../../theme'

export const MembersBody = styled.div<{ $animate?: boolean }>`
  display: grid;
  gap: 20px;
  min-width: 0;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${({ $animate }) =>
      $animate ? `${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards` : 'none'};
  }
  @media (max-width: 680px) { gap: 16px; }
`

export const MembersSkeleton = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
  @media (max-width: 680px) { gap: 16px; }
`

export const MemberSkeletonRow = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;
  align-items: center;
  border-top: 1px solid ${theme.border};
  padding-top: 20px;
  grid-template-columns: minmax(0, 1fr) 188px 104px;
  > div { display: grid; gap: 6px; min-width: 0; }
  @media (max-width: 680px) {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    padding-top: 16px;
    > div { grid-column: 1 / -1; }
  }
`

export const TeamSkeletonBar = styled.span<{ $w: string; $h: string; $r?: string }>`
  display: block;
  width: ${({ $w }) => $w};
  height: ${({ $h }) => $h};
  border-radius: ${({ $r }) => $r ?? '8px'};
  background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  @media (prefers-reduced-motion: reduce) { animation: none !important; }
`

export const MembersErrorBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid ${theme.border};
  padding-top: 20px;
`
