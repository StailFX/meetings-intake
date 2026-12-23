import { css, keyframes } from '@emotion/react'
import { tokens } from '@replica/ui'

export const next = keyframes`from { opacity: .72; transform: translateX(8px) }`
export const previous = keyframes`from { opacity: .72; transform: translateX(-8px) }`
const heroReveal = keyframes`from { opacity: 0; } to { opacity: 1; }`
const heroRise = keyframes`from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); }`

const drift = keyframes`
  to { transform: translateY(-12%) scaleY(1.16); }
`

export const heroBaseStyles = css`
  --lime: ${tokens.color.lime};
  --pine: ${tokens.color.pine};
  --ink: ${tokens.color.ink};
  --sage: #b7c9b8;
  --gutter: clamp(40px, 6.25vw, 120px);
  position: relative; isolation: isolate;
  min-height: 100svh; padding-inline: var(--gutter);
  display: flex; flex-direction: column;
  font: 16px/1.5 ${tokens.font.sans}; color: #fff;
  -webkit-font-smoothing: antialiased;
  background:
    radial-gradient(ellipse at 86% 28%, #1d5a48 0%, transparent 48%),
    radial-gradient(ellipse at 12% 105%, #185044 0%, transparent 47%),
    linear-gradient(118deg, #082b25 20%, #092e27 68%, #08231f);
  &, & *, & *::before, & *::after { box-sizing: border-box; }
  & h1, & h2, & h3, & p, & blockquote { margin: 0; }
  & button { font-family: inherit; -webkit-tap-highlight-color: transparent; }
  & button:focus-visible { outline: 2px solid var(--lime); outline-offset: 3px; }
  & svg { flex: none; }
  .soundscape {
    position: absolute; inset: auto 0 0; width: 100%; height: min(45vh, 480px);
    pointer-events: none; z-index: -1;
  }
  @media (prefers-reduced-motion: no-preference) {
    & > header {
      animation: ${heroReveal} 480ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards;
    }
    & > .composition > .intro {
      animation: ${heroRise} 620ms cubic-bezier(0.22, 0.61, 0.26, 1) 60ms backwards;
    }
    & > .composition > :not(.intro) {
      animation: ${heroRise} 660ms cubic-bezier(0.22, 0.61, 0.26, 1) 130ms backwards;
    }
    @supports (animation-timeline: scroll()) and (animation-range: 0 100vh) {
      .soundscape {
        transform-origin: center bottom;
        animation: ${drift} linear both;
        animation-timeline: scroll();
        animation-range: 0 100vh;
      }
    }
  }
  & header, .composition { width: 100%; max-width: 1330px; margin-inline: auto; }
  & header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 24px 0; border-bottom: 1px solid #e6fff422;
  }
  .branding { display: flex; align-items: center; gap: 12px; font-size: 26px; font-weight: 720; letter-spacing: -.05em; }
  & button.signin {
    border: 1px solid #edfff64f; border-radius: 30px; color: white; font-size: 15px;
    min-height: 44px; padding: 0 21px; gap: 12px; background: transparent;
  }
  .composition {
    display: grid; align-items: center; grid-template-columns: 1.08fr 1fr;
    gap: clamp(40px, 5vw, 82px); margin-block: auto;
    padding: clamp(40px, 7vh, 100px) 0 clamp(80px, 13vh, 160px);
  }
`
