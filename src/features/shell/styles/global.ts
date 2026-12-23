import { css } from '@emotion/react'
import { shellBaseCardsCss } from './baseCards'
import { shellBaseTokensCss } from './baseTokens'
import { shellControlsCss } from './controls'
import { shellHeroGridCss } from './heroGrid'
import { shellNavBrandCss } from './navBrand'
import { shellNavFootCss } from './navFoot'
import { shellResponsiveCss } from './responsive'
import { shellSourcesCss } from './sources'

export const shellGlobalStyles = css`
  ${shellBaseTokensCss}
  ${shellBaseCardsCss}
  ${shellNavBrandCss}
  ${shellNavFootCss}
  ${shellControlsCss}
  ${shellHeroGridCss}
  ${shellSourcesCss}
  ${shellResponsiveCss}
`
