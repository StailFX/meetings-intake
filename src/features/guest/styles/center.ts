import styled from '@emotion/styled'
import { cardActionsCss } from './cardActions'
import { cardHeaderCss } from './cardHeader'
import { accessEnter } from './panel'
import { stageLayoutCss } from './stageLayout'
import { stageStoryCss } from './stageStory'

export const Center = styled.main`
  ${stageLayoutCss}
  ${stageStoryCss}
  ${cardHeaderCss}
  ${cardActionsCss}

  @media (min-width: 960px) {
    .access-card-brand { display: none; }
  }

  @media (max-width: 959px) {
    .access-top-brand { display: none; }
    .access-topbar { padding: 14px 16px 0; }
    .access-topbar:not(:has(.access-home)) { display: none; }
    .access-stage { margin: 0 auto; padding: clamp(16px, 4vh, 36px) 16px 32px; }
  }

  @media (max-width: 600px), (max-height: 520px) {
    .access-topbar { padding: 10px 14px 0; }
    .access-stage { padding: 12px 14px 20px; }
    .access-card { padding: 20px; border-radius: 20px; gap: 14px; }
    .access-card-brand { margin-bottom: 0; }
    .access-card h1 { font-size: clamp(22px, 6.5vw, 26px); }
    && input { font-size: 16px; min-height: 46px; }
    && .access-submit { min-height: 44px; }
    .access-switch-btn { min-height: 44px; }
  }

  @media (max-height: 420px) {
    .access-topbar { padding-top: 6px; }
    .access-stage { padding-top: 6px; padding-bottom: 12px; }
    .access-card { padding: 14px 16px; gap: 10px; }
    .access-card-brand,
    .access-subtitle { display: none; }
  }

  @media (prefers-reduced-motion: no-preference) {
    .access-topbar { animation: ${accessEnter} 460ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards; }
    .access-story { animation: ${accessEnter} 540ms cubic-bezier(0.22, 0.61, 0.26, 1) 40ms backwards; }
    .access-card { animation: ${accessEnter} 560ms cubic-bezier(0.22, 0.61, 0.26, 1) 90ms backwards; }
  }
`
