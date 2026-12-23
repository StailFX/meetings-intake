import { css } from '@emotion/react'
import { tokens } from '@replica/ui'

export const stageLayoutCss = css`
  position: relative;
  isolation: isolate;
  overflow-x: clip;
  min-height: 100vh;
  min-height: 100svh;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  background:
    radial-gradient(ellipse at 86% 24%, #1d5a48 0%, transparent 48%),
    radial-gradient(ellipse at 12% 102%, #175243 0%, transparent 46%),
    linear-gradient(122deg, #072721 15%, #0a3029 66%, #07211c);
  color: #ffffff;
  font-family: ${tokens.font.sans};
  -webkit-font-smoothing: antialiased;

  &, & *, & *::before, & *::after { box-sizing: border-box; }

  .access-soundscape {
    position: absolute;
    inset: auto 0 0;
    width: 100%;
    height: min(44vh, 420px);
    pointer-events: none;
    z-index: 0;
    opacity: 0.46;
  }

  .access-topbar {
    position: relative;
    z-index: 2;
    width: 100%;
    max-width: 1180px;
    margin: 0 auto;
    padding: 20px clamp(16px, 4vw, 48px) 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .access-top-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 21px;
    font-weight: 720;
    letter-spacing: -0.045em;
    color: #ffffff;
  }

  .access-home {
    margin-left: auto;
    border: 1px solid rgba(237, 255, 246, 0.26);
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.04);
    color: #edf8f2;
    font-size: 14px;
    font-weight: 560;
    min-height: 40px;
    padding: 0 18px;
    gap: 8px;
  }
  .access-home:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(216, 246, 162, 0.46);
    color: #ffffff;
  }
  .access-home:focus-visible { outline: 2px solid #d8f6a2; outline-offset: 3px; }

  .access-stage {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 1180px;
    margin: auto;
    padding: clamp(20px, 4vh, 44px) clamp(16px, 4vw, 48px) clamp(28px, 5vh, 52px);
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    align-items: center;
    gap: 32px;
  }
  @media (min-width: 960px) {
    .access-stage {
      grid-template-columns: minmax(0, 1.06fr) minmax(0, 448px);
      justify-items: stretch;
      gap: clamp(44px, 6vw, 108px);
    }
  }
`
