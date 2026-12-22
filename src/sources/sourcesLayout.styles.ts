import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { resolveTheme, viewEnterKeyframes, waveBreatheKeyframes } from '../theme'

export const sourcesSurfaceLayoutCss = css`
  min-width: 0;

  h1 {
    margin: 0;
    font-size: var(--replica-page-title, clamp(26px, 2.5vw, 32px));
    line-height: 1.12;
    letter-spacing: -0.045em;
  }

  h2 {
    margin: 0 0 12px;
    font-size: 20px;
    line-height: 1.25;
    letter-spacing: -0.03em;
  }

  h3 {
    margin: 0 0 8px;
    font-size: 14.5px;
  }

  p { margin: 8px 0 0; }
  .rs-eyebrow { margin: 0 0 8px; }
  .rs-pagehead .rs-muted { font-size: 14px; }
  .rs-box-head h2, .rs-meeting-card h2 { margin: 0; }
  .rs-meeting-card .rs-muted { font-size: 13px; }
  .rs-box-head { flex-wrap: wrap; }
  .rs-meeting-top, .rs-meeting-card, .rs-source-aside { overflow-wrap: anywhere; }
  .rs-meeting-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
    gap: 20px;
    @media (prefers-reduced-motion: no-preference) {
      &[data-animate] {
        animation: ${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1);
      }
    }
  }
  .rs-linked-group { padding-top: 16px; margin-top: 16px; }
  .rs-linked-list li { padding: 0; gap: 0; }
  .rs-linked-list li:hover { transform: none; }
  .rs-related {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    align-items: center;
    border-radius: 11px;
    padding: 12px 14px;
    color: var(--rs-pine);
    text-decoration: none;
    font-size: 14px;
  }
  .rs-related .rs-muted { grid-column: 1; font-size: 13px; }
  .rs-related svg { grid-area: 1 / 2 / 3 / 3; }
  .rs-related:focus-visible { outline: 3px solid var(--rs-pine); outline-offset: 2px; }
  .rs-back-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 16px; margin: 0 0 16px; }
  .rs-back-row .rs-link-btn, .rs-back-row a { min-height: 44px; }
`

export const SourcesHero = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.hero};
  background:
    radial-gradient(circle at 86% 24%, rgba(216, 246, 162, 0.2), transparent 52%),
    linear-gradient(135deg, #0d322b 0%, #13443a 62%, #185145 100%);
  color: #fff;
  padding: clamp(20px, 3vw, 28px) clamp(20px, 3vw, 32px);
  margin-bottom: 20px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.hero};

  h1, .rs-hero-meta, .rs-eyebrow { max-width: 78%; }
  h1 { font-size: clamp(24px, 3.4vw, 38px); color: #fff; }
  .rs-hero-wave i { animation: ${waveBreatheKeyframes} 4.2s ease-in-out infinite; }

  @media (max-width: 520px) {
    h1, .rs-hero-meta, .rs-eyebrow { max-width: 100%; }
    .rs-hero-wave { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    .rs-hero-wave i { animation: none !important; }
  }
`

export const SourcesMeetingCard = styled.li`
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => resolveTheme(theme).surface};
  border: 1px solid ${({ theme }) => resolveTheme(theme).border};
  border-radius: ${({ theme }) => resolveTheme(theme).radii.xl};
  padding: 24px;
  min-width: 0;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.card};
  transition:
    border-color 0.18s ease,
    box-shadow 0.2s ease,
    transform 0.2s ${({ theme }) => resolveTheme(theme).motion.ease};

  &:hover {
    border-color: ${({ theme }) => resolveTheme(theme).borderStrong};
    box-shadow: ${({ theme }) => resolveTheme(theme).shadows.cardHover};
  }
  @media (max-width: 600px) { padding: 16px; }

  .rs-row-actions {
    margin-top: auto;
    padding-top: 20px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .rs-row-actions button {
    flex: 1 1 max-content;
    min-height: 44px;
    max-width: 100%;
    padding-inline: 10px;
    font-size: 13px;
  }
`
