import styled from '@emotion/styled'
import { resolveTheme, viewEnterKeyframes, workspaceColors } from '../../../theme'

export const RemoteWrap = styled.div`
  display: grid;
  min-width: 0;

  > .rs-loading,
  > .rs-remote-outlet {
    grid-area: 1 / 1;
    min-width: 0;
  }
`

export const RemoteOutlet = styled.div`
  min-width: 0;

  &[data-pending='true'] {
    visibility: hidden;
    opacity: 0;
    pointer-events: none;
    max-height: 100vh;
    overflow: hidden;
  }
`

export const LoadingCard = styled.div`
  position: relative;
  min-width: 0;
  padding-block: 0;
  z-index: 2;
  background: ${({ theme }) => resolveTheme(theme).paper};
  opacity: 1;
  transition: opacity 240ms cubic-bezier(0.22, 0.61, 0.26, 1);

  &[data-leaving='true'] {
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`

export const LoadingCardInner = styled.div`
  @media (prefers-reduced-motion: no-preference) {
    animation: ${viewEnterKeyframes} 300ms cubic-bezier(0.22, 0.61, 0.26, 1) both;
  }
  min-width: 0;
  display: grid;
  align-content: start;
  gap: 16px;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

export const ErrorCard = styled.div`
  background: ${workspaceColors.status.danger.softAltBg};
  border: 1px solid ${workspaceColors.status.danger.border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 22px;
  min-width: 0;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  h2 {
    margin: 0 0 8px;
    color: ${({ theme }) => resolveTheme(theme).red};
  }
`
