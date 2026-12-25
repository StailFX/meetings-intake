import { css } from '@emotion/react'
import { replicaTheme, waveBreatheKeyframes, workspaceColors } from '../../../theme'

export const shellHeroGridCss = css`
  .rs-hero-meta { color: ${workspaceColors.nav.heroText}; font-size: 13.5px; margin-top: 10px; }
  .rs-hero-wave {
    position: absolute;
    inset: 16% 26px 16% auto;
    z-index: -1;
    width: 120px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 5px;
    opacity: 0.72;
  }
  .rs-hero-wave i {
    display: block;
    width: 5px;
    border-radius: 999px;
    background: linear-gradient(180deg, ${replicaTheme.lime} 0%, rgba(185, 223, 135, 0.45) 100%);
    transform-origin: center;
    animation: ${waveBreatheKeyframes} 4.2s ease-in-out infinite;
  }
  .rs-hero-wave i:nth-child(2n) { animation-delay: 0.45s; }
  .rs-hero-wave i:nth-child(3n) { animation-delay: 0.9s; }
  .rs-hero-wave i:nth-child(5n) { animation-delay: 1.35s; }

  .rs-meeting-grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
    gap: 16px;
  }
  .rs-meeting-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }
  .rs-pill {
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 11.5px;
    font-weight: 680;
    background: ${workspaceColors.surface.focus};
    color: var(--rs-pine);
  }
  .rs-pill-lime { background: var(--rs-lime); color: ${workspaceColors.ink.pineDark}; }
`
