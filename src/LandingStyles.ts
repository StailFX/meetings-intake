import styled from '@emotion/styled'
import { tokens } from '@replica/ui'
import { replicaTheme } from './theme'

export const Page = styled.div`
  --lime: ${tokens.color.lime};
  --pine: ${tokens.color.pine};
  --muted: ${tokens.color.muted};
  --ink: ${tokens.color.ink};
  --section-space: clamp(80px, 8.5vw, 134px);
  --page-pad: clamp(32px, 6.25vw, 120px);
  --rule: 1px solid #103f3626;
  color: var(--ink); background: ${replicaTheme.bg};
  font: 16px/1.5 ${tokens.font.sans}; -webkit-font-smoothing: antialiased;
  &, & *, & *::before, & *::after { box-sizing: border-box; }
  & h1, & h2, & h3, & p, & ol { margin: 0; }
  & button { font-family: inherit; }
  & svg { flex: none; }
  & :focus-visible { outline: 2px solid var(--pine); outline-offset: 4px; }
  & h1:focus-visible, & header :focus-visible, & footer :focus-visible { outline-color: var(--lime); }
  & h2[tabindex] { scroll-margin-block: clamp(48px, 7vw, 112px); }
  .skip { position: absolute; z-index: 3; left: 16px; top: 12px; transform: translateY(-180%); padding: 12px; border-radius: 12px; background: var(--lime); }
  .skip:focus { transform: none; }
  & nav { display: flex; align-items: center; gap: clamp(20px, 2.4vw, 38px); }
  & nav button { color: #e7f2eb; font-size: 15px; font-weight: 500; min-height: 44px; }
  & nav button:hover, .closing-actions > button:last-child:hover { color: var(--lime); }
  .section-width {
    width: calc(100% - var(--page-pad) * 2); max-width: 1264px; margin-inline: auto;
  }
  .section-width h2 {
    font-size: clamp(42px, 4.1vw, 62px); line-height: 1.08; letter-spacing: -.05em;
    font-weight: 680; text-wrap: balance; color: var(--ink);
  }
  .section-width h2 em {
    font: italic 1.07em/1.1 ${tokens.font.serif};
    color: #285d46; letter-spacing: -.04em;
  }
  .kicker {
    display: flex; align-items: center; gap: 10px; margin-bottom: 20px;
    color: #38644f; font-size: 13px; font-weight: 650; letter-spacing: .12em; text-transform: uppercase;
  }
  .section-width h2 + p {
    color: var(--muted); line-height: 1.55; letter-spacing: -.013em;
    font-size: clamp(17px, 1.36vw, 20px);
  }
  .split { display: grid; align-items: start; gap: clamp(48px, 7vw, 100px); grid-template-columns: 1fr 1.35fr; }
  .next-meeting {
    background: linear-gradient(104deg, #e4eee1 28%, #eaf3d9);
    padding-block: clamp(64px, 7vw, 110px);
  }
  .next-meeting .split { grid-template-columns: 1.2fr 1fr; align-items: center; }
  .next-meeting p { max-width: 43ch; margin-top: 20px; }
  & button.agenda-link {
    gap: 20px; font-size: 16px; min-height: 52px; border-radius: 32px;
    padding: 10px 24px; margin-top: 30px;
  }
  .agenda-link svg { transform: rotate(-45deg); }
  .timeline { list-style: none; padding: 0; }
  .timeline li { display: flex; align-items: center; position: relative; gap: 22px; }
  .timeline li + li { margin-top: 36px; }
  .milestone {
    width: 58px; height: 58px; flex: none; border-radius: 50%; display: grid; place-items: center;
    color: var(--pine); border: 1px solid #103f3626; background: #f9fcf6; z-index: 1;
  }
  .timeline li:last-child .milestone { background: var(--pine); color: var(--lime); }
  .timeline li:not(:last-child)::after {
    content: ''; position: absolute; top: 50%; height: calc(100% + 36px);
    left: 29px; width: 1px; background: #739c7e;
  }
  .timeline strong { display: block; font-size: clamp(20px, 1.8vw, 26px); letter-spacing: -.03em; line-height: 1.22; }
  .timeline time { display: block; color: var(--muted); margin-bottom: 4px; font-size: 15px; }
  [data-faq] { padding-block: var(--section-space); }
  .answers { min-width: 0; border-top: var(--rule); }
  .answers > div { border-bottom: var(--rule); }
  .answers h3 button {
    font-size: clamp(17px, 1.45vw, 20px); font-weight: 600; line-height: 1.35;
    padding: 24px 0; gap: 16px; letter-spacing: -.02em;
  }
  .answers h3 svg { width: 22px; height: 22px; color: var(--pine); }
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
  .closing h2 { color: white; max-width: 24ch; margin: auto; }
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
  .closing-actions button.register:hover { background: #e6ffbd; }
  .footer-line { display: flex; align-items: center; justify-content: space-between; padding: 28px 0; border-top: 1px solid #ffffff30; }
  .footer-line .branding { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 23px; letter-spacing: -.05em; }
  .footer-line button.signin { min-height: 44px; padding-inline: 20px; border: 1px solid #ffffff50; border-radius: 30px; color: white; font-size: 15px; gap: 10px; }
  .footer-line button.signin:hover { background: #ffffff19; }
  @media (max-width: 1199px) { --page-pad: 4vw; }
  @media (max-width: 899px) {
    --page-pad: 5vw;
    --section-space: 72px;
    .section-width { max-width: 660px; }
    .split, .next-meeting .split { grid-template-columns: 100%; gap: 36px; }
    .section-width h2 { font-size: clamp(34px, 6.2vw, 46px); text-wrap: pretty; }
    .timeline li + li { margin-top: 28px; }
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
    .timeline time { font-size: 14px; }
    .milestone { width: 48px; height: 48px; }
    .timeline li:not(:last-child)::after { left: 24px; }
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
