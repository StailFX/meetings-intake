import { Global, css } from '@emotion/react'
import styled from '@emotion/styled'
import type { ReactNode } from 'react'
import { resolveTheme, shimmerKeyframes, viewEnterKeyframes } from '../theme'
import { meetingsBaseStyles } from './meetingsBase.styles'
import { meetingsDetailStyles } from './meetingsDetail.styles'
import { meetingsFormStyles } from './meetingsForm.styles'
import { meetingsHeaderStyles } from './meetingsHeader.styles'
import { meetingsListStyles } from './meetingsList.styles'
import { meetingsSegmentsStyles } from './meetingsSegments.styles'

const importGlobalStyles = css`
  ${meetingsBaseStyles}
  ${meetingsHeaderStyles}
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
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
`

export function MeetingsLayout({ embedded, children }: { embedded: boolean; children: ReactNode }) {
  const content = (
    <>
      <Global styles={importGlobalStyles} />
      {children}
    </>
  )
  if (embedded) {
    return (
      <ImportSurface className="replica-import" aria-label="Импорт и список встреч">
        {content}
      </ImportSurface>
    )
  }
  return <ImportMainSurface className="replica-import">{content}</ImportMainSurface>
}
