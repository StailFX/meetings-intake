import styled from '@emotion/styled'
import { keyframes } from '@emotion/react'
import { tokens } from '@replica/ui'

const next = keyframes`from { opacity: .72; transform: translateX(8px) }`
const previous = keyframes`from { opacity: .72; transform: translateX(-8px) }`
const heroReveal = keyframes`from { opacity: 0; } to { opacity: 1; }`
const heroRise = keyframes`from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); }`

const drift = keyframes`
  to { transform: translateY(-12%) scaleY(1.16); }
`

export const Hero = styled.div`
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
  & [data-dir=next] :is(.recording blockquote, .paper[data-step]) { animation-name: ${next}; }
  & [data-dir=prev] :is(.recording blockquote, .paper[data-step]) { animation-name: ${previous}; }
  & header nav { margin-left: auto; margin-right: 36px; }
  .intro { min-width: 0; }
  .eyebrow {
    display: flex; align-items: center; gap: 11px; color: var(--lime);
    font-size: 13px; font-weight: 600; letter-spacing: .13em; text-transform: uppercase;
  }
  & h1 {
    margin: 27px 0 28px; font-size: clamp(48px, 5vw, 78px); line-height: 1.06;
    font-weight: 700; letter-spacing: -.052em;
  }
  & h1 em {
    display: block; color: var(--lime);
    font: italic 1.12em/1.12 ${tokens.font.serif}; letter-spacing: -.043em;
  }
  .intro p {
    max-width: 26em; font-size: clamp(17px, 1.4vw, 20px);
    letter-spacing: -.012em; line-height: 1.55; color: #d3e2dc; text-wrap: pretty;
  }
  .actions { display: flex; align-items: center; gap: clamp(20px, 2vw, 32px); margin-top: 37px; flex-wrap: wrap; }
  & button.register {
    padding: 0 26px; min-height: 58px; border-radius: 36px;
    font-size: 17px; font-weight: 650; color: var(--pine); background: var(--lime); gap: 22px;
  }
  .register svg { transition: transform 320ms var(--settle); }
  & button.explore {
    display: inline-flex; align-items: center; justify-content: center;
    font-size: 16px; font-weight: 550; gap: 11px; min-height: 46px; color: white;
  }
  .explore span {
    display: grid; place-items: center; border: 1px solid #f3fff894; border-radius: 50%;
    width: 32px; height: 32px; transition: background 280ms;
  }
  @media (hover: hover) {
    & button.explore:hover span { background: #ffffff19; }
    & button.register:hover svg { transform: translateX(3px); }
  }
  @media (max-width: 1199px) {
    --gutter: 4vw;
    .composition { grid-template-columns: 1fr 1.1fr; gap: 3vw; }
    .actions { gap: 16px; }
    & button.register { padding-inline: 20px; font-size: 16px; gap: 12px; }
    & button.explore { font-size: 15px; gap: 8px; }
  }
  @media (max-width: 959px) {
    & header nav { display: none; }
    --gutter: 5vw;
    .composition { grid-template-columns: 100%; max-width: 620px; gap: 42px; padding-block: 55px 85px; }
    & h1 { font-size: clamp(42px, 8.9vw, 70px); margin-block: 20px; }
    .intro p { max-width: 32em; }
    .soundscape { height: 36%; }
    .actions { margin-top: 25px; gap: 24px; }
  }
  @media (max-width: 560px) {
    --gutter: clamp(16px, 5vw, 24px);
    & header { padding: 12px 0; }
    .branding { font-size: 22px; gap: 9px; }
    .branding svg { width: 32px; height: 32px; }
    & button.signin { font-size: 14px; padding-inline: 16px; gap: 9px; }
    .composition { gap: 22px; padding-block: 22px 40px; }
    .eyebrow { font-size: 11px; gap: 8px; }
    .eyebrow svg { width: 18px; height: 18px; }
    & h1 { font-size: clamp(34px, 10.4vw, 54px); margin: 14px 0 16px; }
    .intro p { font-size: 16px; line-height: 1.45; }
    .actions { gap: 8px 14px; margin-top: 18px; }
    & button.register { min-height: 50px; font-size: 15px; padding-inline: 17px; gap: 10px; }
    & button.explore { font-size: 14px; gap: 7px; }
    .explore span { width: 25px; height: 25px; }
  }
  @media (max-width: 349px) { .paper[data-step] h3 { min-height: 2lh; } }
  @media (max-width: 429px) {
    .actions { justify-content: space-between; gap: 10px; flex-wrap: nowrap; }
    & button.register { padding-inline: 14px; gap: 0; }
    & button.register svg { display: none; }
    & button.explore { gap: 6px; white-space: normal; line-height: 1.25; }
    .explore span { flex: none; }
  }
  @media (max-width: 374px) {
    .actions { gap: 8px; }
    & button.register { font-size: 14px; padding-inline: 12px; flex-shrink: 0; }
    & button.explore { font-size: 14px; }
    .explore span { width: 22px; height: 22px; }
    .composition { gap: 18px; padding-top: 16px; }
    .intro p { font-size: 15px; }
    & h1 { margin-block: 12px; }
  }
  @media (max-width: 359px) {
    & button.explore { max-width: 118px; text-align: left; }
  }
  @media (max-width: 306px) {
    .actions { flex-wrap: wrap; }
  }
  @media (prefers-reduced-motion: reduce) {
    & *, & *::before, & *::after { transition: none !important; animation: none !important; }
    & button.register:hover svg { transform: none; }
  }
`
