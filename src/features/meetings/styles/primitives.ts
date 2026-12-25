import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { resolveTheme, shimmerKeyframes, viewEnterKeyframes, workspaceColors } from '../../../theme'
import { meetingsBaseStyles } from './base'
import { meetingsDetailStyles } from './detail'
import { meetingsFormStyles } from './form'
import { meetingsHeaderStyles } from './header'
import { meetingsListStyles } from './list'
import { meetingsSegmentsStyles } from './segments'
import { meetingsTabsStyles } from './tabs'

export const importGlobalStyles = css`
  ${meetingsBaseStyles}
  ${meetingsHeaderStyles}
  ${meetingsTabsStyles}
  ${meetingsFormStyles}
  ${meetingsListStyles}
  ${meetingsSegmentsStyles}
`

export const ImportSurface = styled.section`
  width: 100%;
  min-width: 0;
  color: ${({ theme }) => resolveTheme(theme).ink};
  ${meetingsDetailStyles}
`

export const ImportMainSurface = styled.main`
  width: 100%;
  min-width: 0;
  color: ${({ theme }) => resolveTheme(theme).ink};
  ${meetingsDetailStyles}
`

export const ImportCard = styled.section`
  margin-block: 0 20px;
  padding: 24px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  background: ${({ theme }) => resolveTheme(theme).surface};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
  min-width: 0;
`

export const ImportFormCard = styled.form`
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

export const ImportSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
`
