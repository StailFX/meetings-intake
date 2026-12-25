import styled from '@emotion/styled'
import { resolveTheme, workspaceColors } from '../../../theme'

export const ErrorStateCard = styled.section`
  background: ${workspaceColors.status.danger.softAltBg};
  border: 1px solid ${workspaceColors.status.danger.border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 22px;
  min-width: 0;
  max-width: 680px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  h2 {
    margin: 0 0 8px;
    color: ${({ theme }) => resolveTheme(theme).red};
  }

  p {
    margin: 0 0 14px;
    color: ${({ theme }) => resolveTheme(theme).muted};
  }

  @media (max-width: 600px) {
    padding: 16px;
  }
`
