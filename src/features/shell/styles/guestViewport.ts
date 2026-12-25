import { css, keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { guestColors } from '../../../theme'

export const guestBodyStyle = css`body { margin: 0; }`

const guestEnter = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

export const GuestViewport = styled.div<{ $leaving?: boolean }>`
  min-height: 100vh;
  min-height: 100svh;
  background: ${guestColors.splash.start};

  > .rs-guest-view {
    opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
    pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
    transition: opacity 150ms cubic-bezier(0.4, 0, 0.2, 1);

    @media (prefers-reduced-motion: no-preference) {
      &:not([data-leaving]) {
        animation: ${guestEnter} 320ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
      }
    }

    &[data-leaving] { animation: none; opacity: 0; }
    @media (prefers-reduced-motion: reduce) { opacity: 1; transition: none; animation: none; }
  }
`
