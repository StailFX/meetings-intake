import styled from '@emotion/styled'
import { showcaseBaseStyles } from './showcaseBase'
import { showcaseCardsStyles } from './showcaseCards'
import { showcaseMediaStyles } from './showcaseMedia'
import { showcaseSheetStyles } from './showcaseSheet'

export const Showcase = styled.section`
  ${showcaseBaseStyles}
  ${showcaseSheetStyles}
  ${showcaseCardsStyles}
  ${showcaseMediaStyles}
`
