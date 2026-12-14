import styled from '@emotion/styled'
import { keyframes } from '@emotion/react'
import { replicaTheme as theme } from './theme'

const rise = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
`
const sweep = keyframes`
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
`
const sound = keyframes`
  from { transform: scaleY(.18); }
  to { transform: scaleY(1); }
`
const slideNext = keyframes`
  from { opacity: 0; transform: translateX(14px); }
  to { opacity: 1; transform: translateX(0); }
`
const slidePrev = keyframes`
  from { opacity: 0; transform: translateX(-14px); }
  to { opacity: 1; transform: translateX(0); }
`
const settle = keyframes`
  from { transform: translateY(8px) rotate(-8deg) scale(.9); }
  to { transform: none; }
`

export const Page = styled.main`
  --ease: cubic-bezier(.22,.75,.22,1);
  background: #f9f9f3;
  color: ${theme.pineDeep};
  min-height: 100svh;
  overflow-x: clip;
  font: 16px/1.5 Inter, system-ui, sans-serif;
  text-align: left;
  overflow-wrap: anywhere;
  &, & *, & *::after, & *::before { box-sizing: border-box; }
  & :is(h1,h2,h3,p,ol,blockquote) { margin: 0; padding: 0; color: inherit; }
  & button { cursor: pointer; font-family: inherit; }
  & button:focus-visible { outline: 3px solid ${theme.pine}; outline-offset: 4px; }
  .rl-wrap { max-width: 1400px; padding: 0 clamp(20px, 6vw, 92px); margin: auto; }
  header, footer, .rl-brand, .rl-row, nav, .rl-footer-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .rl-footer-actions { justify-content: flex-end; }
  header { padding-block: 22px; border-bottom: 1px solid ${theme.line}; }
  header > button, footer button, .rl-copy button { min-height: 46px; gap: 14px; padding-inline: 22px; border-radius: 99px; font-size: 16px; }
  .rl-login { border-color: #b7c8bc; background: transparent; }
  .rl-login svg { width: 17px; }
  .rl-brand { font-size: 25px; font-weight: 750; letter-spacing: -.05em; }
  .rl-brand svg { background: ${theme.pine}; color: ${theme.lime}; border-radius: 12px; }
  nav { gap: 32px; }
  nav button, .rl-question button { background: none; border: 0; padding: 0; color: inherit; }
  nav button { min-height: 44px; font-size: 15px; font-weight: 550; position: relative; }
  nav button::after { content: ''; position: absolute; inset: auto 0 5px; height: 2px; background: currentColor;
    transform: scaleX(0); transform-origin: left; transition: transform 230ms var(--ease); }
  nav button:hover::after { transform: scaleX(1); }

  .rl-hero {
    display: grid;
    grid-template-columns: minmax(0, .98fr) minmax(0, 1fr);
    gap: clamp(24px, 3.8vw, 64px);
    align-items: center;
    padding-block: clamp(62px, 7vw, 108px);
  }
  .rl-copy { z-index: 1; }
  h1 { font: 720 clamp(43px, 5.85vw, 82px)/1.07 Inter, system-ui, sans-serif; letter-spacing: -.05em; }
  h1 em { font: italic 1.12em/1.03 Georgia, 'Times New Roman', serif; display: inline-block; letter-spacing: -.044em; position: relative; }
  h1 em::before {
    content: ''; position: absolute; z-index: -1; inset: 78% -2% 2%;
    background: #d3f68b; border-radius: 70% 15% 50% 12%;
    transform-origin: left; animation: ${sweep} 640ms 200ms var(--ease) backwards;
  }
  .rl-copy p {
    margin: 32px 0; max-width: 23em; color: #435d54; font-size: clamp(17px, 1.45vw, 20px);
    text-wrap: pretty; animation: ${rise} 490ms 60ms var(--ease) backwards;
  }
  .rl-copy button {
    min-height: 58px; padding-inline: 26px; font-size: 17px; gap: 24px;
    box-shadow: 0 12px 24px -16px #0a362d99; animation: ${rise} 490ms 130ms var(--ease) backwards;
  }
  :is(header,footer,.rl-copy) button svg { transition: transform 250ms var(--ease); }
  :is(header,footer,.rl-copy) button:hover svg { transform: translateX(4px); }

  .rl-stage { isolation: isolate; position: relative; min-width: 0; }
  .rl-orbits {
    position: absolute; z-index: -1; inset: -15% -11% -8% -10%; pointer-events: none;
    mask-image: radial-gradient(ellipse, #000 45%, transparent 71%); overflow: clip;
  }
  .rl-orbits i { position: absolute; inset: 16% 2%; border: 1px solid #87b18c85; border-radius: 50%; }
  .rl-stack { animation: ${rise} 620ms var(--ease); }
  .rl-record {
    margin-right: 7%; color: white; border-radius: 30px;
    background: radial-gradient(ellipse at 98% 0, #236654, transparent 70%), linear-gradient(130deg,#10483b,#07342e);
    padding: clamp(24px, 2.8vw, 40px); padding-bottom: 78px;
    box-shadow: 0 24px 54px -30px #174d4173;
  }
  .rl-row strong { font-size: 16px; letter-spacing: -.015em; }
  .rl-counter { color: #d1e5d9; font-size: 14px; font-variant-numeric: tabular-nums; }
  .rl-player { display: flex; gap: 20px; align-items: center; margin: 24px 0; }
  .rl-player .rl-play, .rl-controls > button {
    display: grid; place-items: center; padding: 0; width: 46px; height: 46px; border-radius: 50%; flex: none;
  }
  .rl-player .rl-play {
    width: 54px; height: 54px; border: 0; color: ${theme.pineDeep}; background: ${theme.lime};
  }
  .rl-player .rl-play:hover { background: #e2ffac; color: ${theme.pineDeep}; box-shadow: 0 0 0 6px #d8f6a222; }
  .rl-player .rl-play:focus-visible { outline-color: white; }
  .rl-wave {
    flex: 1; display: flex; height: 70px; align-items: center; justify-content: space-between;
  }
  .rl-wave i {
    --fill: clamp(0%, (var(--played, 0) - var(--position)) * 5600%, 100%);
    width: 1%; min-width: 1px; border-radius: 8px;
    background: linear-gradient(90deg, #daff94 var(--fill), #96bfae var(--fill));
    animation: ${sound} 400ms var(--ease) backwards;
  }
  .rl-record blockquote { min-height: 2.6em; font-size: clamp(21px, 1.85vw, 27px); line-height: 1.3; letter-spacing: -.025em;
    font-weight: 500; text-wrap: balance; }
  .rl-stage[data-dir=next] .rl-record blockquote { animation: ${slideNext} 180ms var(--ease) both; }
  .rl-stage[data-dir=prev] .rl-record blockquote { animation: ${slidePrev} 180ms var(--ease) both; }
  blockquote em { color: ${theme.lime}; font-style: normal; }
  .rl-result { margin: -42px 0 0 12%; position: relative; }
  .rl-task {
    display: grid; align-items: center; gap: 14px; grid-template-columns: auto minmax(0,1fr);
    background: #fff; padding: 24px; border: 1px solid #e0e9df; border-radius: 22px;
    box-shadow: 0 24px 42px -20px #103d3238, 0 2px 6px #0b342b08;
  }
  .rl-stage[data-dir=next] .rl-task { animation: ${slideNext} 220ms 60ms var(--ease) both; }
  .rl-stage[data-dir=prev] .rl-task { animation: ${slidePrev} 220ms 60ms var(--ease) both; }
  .rl-task strong { font-size: 19px; line-height: 1.28; letter-spacing: -.03em; }
  .rl-check { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 10px; background: ${theme.lime}; color: ${theme.pine}; }
  .rl-meta, .rl-meta span, .rl-controls, .rl-dots { display: flex; align-items: center; }
  .rl-meta { grid-column: 2; font-size: 14px; color: #45635a; gap: 20px; }
  .rl-meta span { gap: 8px; }
  .rl-meta b { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #e0eee9; color: ${theme.pine}; }
  .rl-controls { justify-content: center; gap: 14px; margin-top: 26px; }
  .rl-controls > button {
    border: 1px solid #c0d0c3; color: ${theme.pine}; background: #f9f9f3;
    transition: background 200ms var(--ease), color 200ms var(--ease), border-color 200ms var(--ease);
  }
  .rl-controls > button:hover { color: white; background: ${theme.pine}; border-color: ${theme.pine}; }
  .rl-dots { gap: 2px; }
  .rl-dot {
    display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
    background: transparent; transition: background 200ms var(--ease);
  }
  .rl-dot:hover { background: rgba(16, 63, 54, 0.08); }
  .rl-dot:focus-visible { outline: 3px solid ${theme.pine}; outline-offset: 2px; }
  .rl-dot span {
    display: block; width: 8px; height: 8px; border-radius: 99px; background: #9db6a6;
    transition: width 220ms var(--ease), background 200ms var(--ease);
  }
  .rl-dot:hover span { background: #5a7f71; }
  .rl-dot[aria-current=true] span { width: 24px; background: ${theme.pine}; }

  .rl-steps, .rl-faq { padding-block: clamp(44px, 5vw, 74px); border-top: 1px solid ${theme.line}; }
  h2 { font-size: clamp(30px, 3vw, 44px); font-weight: 680; line-height: 1.12; letter-spacing: -.045em; scroll-margin-top: 28px; }
  h2:focus { outline: none; }
  .rl-steps ol { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 5%; list-style: none; margin-top: 36px; }
  .rl-icon { background: #e1efda; display: grid; place-items: center; width: 56px; height: 56px; border-radius: 18px; margin-bottom: 20px; color: ${theme.pine}; }
  .rl-steps li:nth-child(2) .rl-icon { background: #f4e7ca; color: #895320; }
  .rl-steps li:last-child .rl-icon { background: #dcebee; color: #26595f; }
  @supports (animation-timeline: view()) {
    .rl-icon {
      animation: ${settle} linear;
      animation-timeline: view();
      animation-range: entry 0% entry 90%;
    }
  }
  h3 { font-size: clamp(19px, 1.65vw, 23px); line-height: 1.3; letter-spacing: -.03em; font-weight: 660; }
  .rl-steps p, .rl-faq p { color: ${theme.muted}; margin-top: 10px; line-height: 1.55; text-wrap: pretty; }
  .rl-faq { display: grid; grid-template-columns: 2fr 3fr; gap: 32px; }
  .rl-question + .rl-question { border-top: 1px solid ${theme.line}; }
  .rl-question button { display: flex; justify-content: space-between; gap: 24px; align-items: center; text-align: left; width: 100%; padding: 20px 0; font: 600 18px/1.4 Inter,system-ui,sans-serif; letter-spacing: -.02em; }
  .rl-question button span { display: grid; place-items: center; width: 26px; height: 26px; flex: none; }
  .rl-question button span::before, .rl-question button span::after { content: ''; grid-area: 1/1; height: 2px; width: 16px; background: ${theme.pine}; transition: transform 240ms var(--ease); }
  .rl-question button span::after { transform: rotate(90deg); }
  .rl-question button[aria-expanded=true] span::after { transform: rotate(0deg); }
  .rl-answer { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 300ms var(--ease); }
  .rl-answer[aria-hidden=false] { grid-template-rows: 1fr; }
  .rl-answer > div { overflow: hidden; }
  .rl-answer p { margin: 0; padding: 0 32px 20px 0; }
  footer { padding-block: 36px; border-top: 1px solid ${theme.line}; }

  @media (min-width: 901px) and (max-width: 1190px) {
    .rl-task strong { min-height: 2.56em; display: flex; align-items: center; }
    .rl-task { padding: 20px; }
  }
  @media (max-width: 900px) {
    .rl-wrap { max-width: 728px; }
    .rl-orbits { inset-inline: -5%; }
    .rl-hero, .rl-faq { grid-template-columns: minmax(0,1fr); }
    .rl-hero { padding-block: 54px; gap: 50px; }
    h1 { font-size: clamp(38px, 10.6vw, 72px); }
    .rl-copy p { margin: 24px 0; max-width: 30em; }
    .rl-steps ol { grid-template-columns: 1fr; gap: 28px; }
    .rl-steps li { display: grid; grid-template-columns: auto 1fr; gap: 5px 18px; }
    .rl-icon { grid-row: span 2; margin-bottom: 0; }
    .rl-steps p { margin: 0; }
    nav { gap: 16px; }
  }
  @media (max-width: 670px) {
    header { flex-wrap: wrap; padding: 16px 0 0; }
    nav { order: 1; width: 100%; justify-content: flex-start; gap: 26px; }
    nav button { font-size: 14px; }
    .rl-copy button { width: 100%; }
    .rl-hero { padding-block: 36px; gap: 36px; }
    .rl-record { border-radius: 22px; padding: 22px 20px 56px; margin-right: 3%; }
    .rl-player { gap: 14px; margin: 20px 0; }
    .rl-wave { height: 46px; }
    .rl-player .rl-play { width: 46px; height: 46px; }
    .rl-result { margin: -32px 0 0 5%; }
    .rl-task { padding: 16px; gap: 10px; border-radius: 16px; }
    .rl-task strong { font-size: 17px; min-height: 2.56em; display: flex; align-items: center; }
    .rl-controls { margin-top: 20px; }
    .rl-question button { font-size: 17px; }
    footer { flex-wrap: wrap; gap: 16px; }
    .rl-footer-actions { flex-wrap: wrap; }
  }
  @media (max-width: 480px) {
    .rl-brand { font-size: 21px; gap: 8px; }
    .rl-brand svg { width: 34px; height: 34px; }
    header > .rl-login { padding-inline: 15px; gap: 8px; font-size: 15px; }
    .rl-record blockquote { font-size: 19px; }
    .rl-row strong { font-size: 15px; }
    .rl-icon { width: 42px; height: 42px; border-radius: 13px; }
    .rl-icon svg { width: 24px; height: 24px; }
    .rl-meta { grid-column: 1 / -1; }
    .rl-controls { gap: 10px; }
    .rl-dots { gap: 4px; }
    .rl-footer-actions { width: 100%; flex-direction: column; align-items: stretch; gap: 10px; }
    footer button { width: 100%; }
  }
  @media (max-width: 365px) {
    .rl-record blockquote { min-height: 3.9em; }
    .rl-steps li { column-gap: 12px; }
    .rl-question button { gap: 8px; }
  }
  @media (prefers-reduced-motion: reduce) {
    &&& *, &&& *::before, &&& *::after {
      animation: none !important;
      animation-timeline: auto !important;
      transition: none !important;
    }
    :is(header, footer, .rl-copy) button:hover svg { transform: none; }
  }
`
