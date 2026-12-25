import styled from '@emotion/styled'
import { resolveTheme, waveBreatheKeyframes, workspaceColors } from '../../../theme'

export const SourcesHero = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.hero};
  background:
    radial-gradient(circle at 86% 24%, rgba(216, 246, 162, 0.2), transparent 52%),
    linear-gradient(135deg, ${workspaceColors.ink.pineDeep} 0%, ${workspaceColors.ink.pineHeroMid} 62%, ${workspaceColors.ink.pineHeroEnd} 100%);
  color: ${workspaceColors.surface.white};
  padding: clamp(20px, 3vw, 28px) clamp(20px, 3vw, 32px);
  margin-bottom: 20px;
  box-shadow: ${({ theme }) => resolveTheme(theme).shadows.hero};

  h1, .rs-hero-meta, .rs-eyebrow { max-width: 78%; }
  h1 { font-size: clamp(24px, 3.4vw, 38px); color: ${workspaceColors.surface.white}; }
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

export const SourcesNoticeBanner = styled.div`
  margin-bottom: 16px;
  padding: 12px 16px;
  background: ${({ theme }) => resolveTheme(theme).surfaceSoft};
  border-color: ${({ theme }) => resolveTheme(theme).borderStrong};
  color: ${({ theme }) => resolveTheme(theme).pineDeep};
`
