import { css, keyframes } from '@emotion/react'
import styled from '@emotion/styled'
import { resolveTheme } from '../theme'
import { shellBaseCss } from './shellBase.styles'
import { shellControlsCss } from './shellControls.styles'
import { shellNavCss } from './shellNav.styles'
import { shellResponsiveCss } from './shellResponsive.styles'
import { shellSourcesCss } from './shellSources.styles'

export const shellGlobalStyles = css`
  ${shellBaseCss}
  ${shellNavCss}
  ${shellControlsCss}
  ${shellSourcesCss}
  ${shellResponsiveCss}
`

const shellEnterKeyframes = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`

export const ShellLayout = styled.div`
  display: grid;
  grid-template-columns: 232px minmax(0, 1fr);
  min-height: 100vh;
  background: ${({ theme }) => resolveTheme(theme).paper};
  color: ${({ theme }) => resolveTheme(theme).ink};

  @media (prefers-reduced-motion: no-preference) {
    animation: ${shellEnterKeyframes} 300ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
  }
  @media (max-width: 1180px) { grid-template-columns: 204px minmax(0, 1fr); }
  @media (max-width: 900px) { display: block; max-width: 100%; }
`

export const Sidebar = styled.aside`
  align-self: stretch;
  min-height: 100vh;
  background: linear-gradient(180deg, #0d322b 0%, #134138 100%);
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.07);
  color: #fff;

  @media (max-width: 900px) {
    position: sticky;
    top: 0;
    z-index: 30;
    min-height: 0;
    height: auto;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    padding: 10px 12px;
    background: linear-gradient(135deg, #0d322b 0%, #14433a 100%);
    box-shadow: 0 8px 20px -12px rgba(13, 50, 43, 0.45);
  }
`

export const SidebarInner = styled.div`
  position: sticky;
  top: 0;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  padding: 24px 14px 18px;
  gap: 6px;

  @media (max-width: 1180px) { padding: 20px 10px 14px; }
  @media (max-width: 900px) { position: static; height: auto; overflow: visible; padding: 0; gap: 8px; }
`

export const RightWorkspace = styled.div`
  min-width: 0;
  display: flex;
  flex-direction: column;
`

export const TopBar = styled.header`
  position: sticky;
  top: 0;
  z-index: 20;
  min-height: 62px;
  padding: 10px max(min(3.5vw, 48px), (100% - 1360px) / 2 + 48px);
  border-bottom: 1px solid rgba(16, 63, 54, 0.09);
  background: var(--rs-paper);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;

  @media (max-width: 900px) { display: none; }
`

export const MainContent = styled.main`
  &:focus-visible { outline: 2px solid var(--rs-pine); outline-offset: -3px; }
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: clamp(20px, 3vw, 32px) clamp(14px, 3.5vw, 48px) 48px;
  min-width: 0;

  @media (max-width: 600px) { padding: 16px 12px 36px; }
`
