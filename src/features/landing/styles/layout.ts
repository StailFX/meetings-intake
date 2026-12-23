import { css } from '@emotion/react'
import { tokens } from '@replica/ui'

export const landingLayoutStyles = css`
  [data-faq] { padding-block: var(--section-space); }
  .answers { min-width: 0; border-top: var(--rule); }
  .answers > div { border-bottom: var(--rule); }
  .answers h3 button {
    font-size: clamp(17px, 1.45vw, 20px); font-weight: 600; line-height: 1.35;
    padding: 24px 0; gap: 16px; letter-spacing: -.02em;
  }
  .answers [role=region] { transition-duration: 520ms, 0s; }
  .answers [role=region][data-open=false] { transition-delay: 0s, 520ms; }
  .answers h3 svg { transition-duration: 440ms; width: 22px; height: 22px; color: var(--pine); }
  .answers p { font-size: 17px; line-height: 1.56; padding: 0 24px 15px 0; color: var(--muted); max-width: 68ch; }
  & footer { color: white; background: ${tokens.color.pineDeep}; }
  .closing {
    position: relative; isolation: isolate; text-align: center;
    padding: clamp(80px, 8vw, 126px) 0 clamp(98px, 10vw, 146px);
    background: radial-gradient(ellipse at 50% 20%, #195442, transparent 75%);
  }
  .closing .soundscape {
    position: absolute; z-index: -1; inset: auto 0 0; width: 100%; height: 54%; opacity: .7;
    pointer-events: none;
  }
  .closing h2 { color: white; max-width: 32ch; margin: auto; }
  .closing h2 em {
    display: block; color: var(--lime); text-decoration: underline;
    text-decoration-thickness: .035em; text-decoration-color: #d8f6a26b; text-underline-offset: .13em;
  }
  .closing .section-width p { color: #d3e2dc; max-width: 50ch; margin: 22px auto 0; text-wrap: balance; }
  .closing-actions { display: flex; align-items: center; justify-content: center; gap: 32px; margin-top: 34px; }
  .closing-actions button { min-height: 48px; display: inline-flex; gap: 10px; align-items: center; font-weight: 550; }
  .closing-actions button.register {
    padding: 0 26px; min-height: 56px; gap: 20px; font-size: 17px;
    background: var(--lime); color: var(--pine); border-radius: 30px; font-weight: 650;
  }
  .footer-line { display: flex; align-items: center; justify-content: space-between; padding: 28px 0; border-top: 1px solid #ffffff30; }
  .footer-line .branding { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 23px; letter-spacing: -.05em; }
  .footer-line button.signin { min-height: 44px; padding-inline: 20px; border: 1px solid #ffffff50; border-radius: 30px; color: white; font-size: 15px; gap: 10px; }
  @media (max-width: 1199px) { --page-pad: 4vw; }
  @media (max-width: 899px) {
    --page-pad: 5vw;
    --section-space: 72px;
    .section-width { max-width: 660px; }
    .split, .next-meeting .split { grid-template-columns: 100%; gap: 36px; }
    .section-width h2 { font-size: clamp(34px, 6.2vw, 46px); text-wrap: pretty; }
    .timeline { --gap: 30px; }
    .footer-line { flex-wrap: wrap; gap: 16px; }
    .footer-line nav { order: 3; width: 100%; gap: 24px; }
  }
  @media (max-width: 560px) {
    --page-pad: clamp(16px, 5vw, 24px);
    --section-space: 60px;
    .section-width h2 { font-size: clamp(30px, 8.5vw, 40px); }
    .section-width h2 + p, .answers p { font-size: 16px; }
    .kicker { font-size: 11px; margin-bottom: 16px; }
    .next-meeting { padding-block: 54px; }
    .timeline li { gap: 16px; }
    .timeline strong { font-size: 19px; }
    .timeline time, .timeline div > span { font-size: 14px; }
    .timeline { --node: 48px; }
    .answers h3 button { font-size: 16px; padding: 20px 0; }
    .answers p { padding-right: 0; }
    .closing { padding: 64px 0 74px; }
    .closing-actions { flex-direction: column; gap: 8px; margin-top: 24px; }
    .closing-actions button.register { width: 100%; }
    .footer-line { padding: 24px 0 14px; }
    .footer-line nav { gap: 12px; justify-content: space-between; }
    .footer-line nav button { font-size: 14px; }
  }
  @media (prefers-reduced-motion: reduce) {
    & *, & *::before, & *::after { transition: none !important; animation: none !important; }
  }
`
