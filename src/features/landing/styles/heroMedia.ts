import { css } from '@emotion/react'

export const heroMediaStyles = css`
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
