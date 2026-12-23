import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'

const SETTLE_EASE = 'cubic-bezier(0.22, 0.61, 0.26, 1)'

const stageEnterKeyframes = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

const headRiseKeyframes = keyframes`
  from { transform: translateY(8px); }
  to { transform: translateY(0); }
`

const crumbEnterKeyframes = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: translateY(0); }
`

export const CrumbTitle = styled.strong`
  display: inline-block;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${crumbEnterKeyframes} 360ms ${SETTLE_EASE} backwards;
  }
`

export const StageContainer = styled.div<{ $leaving?: boolean; $subview?: boolean }>`
  min-height: 240px;
  opacity: ${({ $leaving }) => ($leaving ? 0 : 1)};
  pointer-events: ${({ $leaving }) => ($leaving ? 'none' : 'auto')};
  transition: opacity ${({ $subview }) => ($subview ? '115ms' : '160ms')} cubic-bezier(0.4, 0, 0.2, 1);

  @media (prefers-reduced-motion: no-preference) {
    &:not([data-leaving]):not(:has(.rs-remote-wrap)),
    &:not([data-leaving]) .rs-remote-wrap > .rs-remote-outlet:not([data-pending]):not([data-from-loading]) {
      animation: ${stageEnterKeyframes} ${({ $subview }) => ($subview ? '320ms' : '440ms')} ${SETTLE_EASE} backwards;
    }

    &:not([data-leaving]) :is(.ri-pagehead, .rs-pagehead, .ra-heading),
    &:not([data-leaving]) .rs-remote-wrap > .rs-remote-outlet:not([data-pending]):not([data-from-loading]) header:has(h1) {
      animation: ${headRiseKeyframes} ${({ $subview }) => ($subview ? '340ms' : '460ms')} ${SETTLE_EASE} backwards;
    }
  }

  &[data-leaving] { animation: none; opacity: 0; pointer-events: none; }
  @media (prefers-reduced-motion: reduce) { opacity: 1; transition: none; }
`
