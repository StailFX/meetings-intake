import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { resolveTheme, shimmerKeyframes, viewEnterKeyframes, workspaceColors } from '../../../theme'
import { agendaBaseStyles } from './base'
import { agendaControlsStyles } from './controls'
import { agendaFiltersStyles } from './filters'
import { agendaHeroStyles } from './hero'
import { agendaLayoutStyles } from './layout'
import { agendaListStyles } from './list'
import { agendaPickerStyles } from './picker'
import { agendaResponsiveStyles } from './responsive'
import { agendaTopicsStyles } from './topics'

export const agendaGlobalStyles = css`
  ${agendaBaseStyles}
  ${agendaHeroStyles}
  ${agendaLayoutStyles}
  ${agendaControlsStyles}
  ${agendaFiltersStyles}
  ${agendaListStyles}
  ${agendaTopicsStyles}
  ${agendaPickerStyles}
  ${agendaResponsiveStyles}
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

export const AgendaHero = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.hero};
`

export const AgendaBox = styled.section`
  min-width: 0;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

export const AgendaSummaryAside = styled.aside`
  min-width: 0;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
`

export const AgendaTopicItem = styled.li`
  border-radius: 14px;
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  background: ${workspaceColors.surface.paper};
`

export const AgendaSkeletonBar = styled.div`
  border-radius: 10px;
  background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
`
