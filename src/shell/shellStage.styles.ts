import { keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { resolveTheme, toastInKeyframes } from '../theme'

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

export const SandboxBanner = styled.aside`
  margin-bottom: 18px;
  background: linear-gradient(135deg, #ffffff 0%, #f5f9ef 100%);
  border: 1px solid rgba(16, 63, 54, 0.16);
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 22px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  p { margin: 6px 0 10px; color: ${({ theme }) => resolveTheme(theme).muted}; }
  @media (max-width: 600px) { padding: 16px; }
`

export const DisabledSectionCard = styled.section`
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 24px;
  max-width: 680px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};

  h1 {
    margin: 0 0 8px;
    font-size: clamp(22px, 2.8vw, 30px);
    letter-spacing: -0.04em;
    color: ${({ theme }) => resolveTheme(theme).ink};
  }
  @media (max-width: 600px) { padding: 16px; }
`

export const ToastBanner = styled.div`
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: ${tokens.z.toast};
  max-width: min(390px, calc(100vw - 36px));
  background: #0f342c;
  color: #f4f9f1;
  border: 1px solid rgba(216, 246, 162, 0.25);
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 13.5px;
  font-weight: 540;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.toast};
  animation: ${toastInKeyframes} 220ms ${({ theme }) => resolveTheme(theme).motion.ease} both;
`

export const AudioLink = styled.a`
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.06);
  color: #eaf5ee;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.md};
  padding: 9px 12px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
  text-decoration: none;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ${({ theme }) => resolveTheme(theme).motion.ease};

  &:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.13);
    border-color: rgba(216, 246, 162, 0.45);
    transform: translateY(-1px);
  }
  &:active:not(:disabled) { transform: scale(0.985); }
  &:disabled { opacity: 0.6; cursor: wait; }
`
