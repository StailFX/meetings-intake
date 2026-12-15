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
  --settle: cubic-bezier(.22, .61, .26, 1);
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
    overflow: hidden; color: white; isolation: isolate; position: relative;
    background: radial-gradient(ellipse at 75% 100%, #1b5646, transparent 70%), #0b342d;
    padding-block: clamp(68px, 7vw, 110px);
  }
  .next-meeting .split { grid-template-columns: 1.15fr 1fr; align-items: center; }
  .next-meeting .kicker, .next-meeting h2 em { color: var(--lime); }
  .next-meeting h2 { color: white; }
  .next-meeting h2 em { display: block; }
  .next-meeting h2 + p { max-width: 44ch; margin-top: 20px; color: #d3e2dc; }
  & button.agenda-link {
    gap: 20px; font-size: 16px; min-height: 52px; border-radius: 32px;
    padding: 10px 24px; margin-top: 30px; background: var(--lime); color: var(--pine);
  }
  && button:is(.agenda-link, .register):hover { background: #e6ffbd; }
  && button:is(.agenda-link, .register):active { background: #c4e98c; }
  && button.signin:hover { background: #ffffff19; }
  && button.signin:active { background: #ffffff30; }
  & button.agenda-link:focus-visible { outline-color: var(--lime); }
  .agenda-link svg { transform: rotate(-45deg); }
  .timeline { --node: 58px; --gap: 44px; list-style: none; padding: 0; }
  .timeline li { display: flex; align-items: center; position: relative; gap: 22px; }
  .timeline li + li { margin-top: var(--gap); }
  .milestone {
    width: var(--node); height: var(--node); flex: none; border-radius: 50%; display: grid; place-items: center;
    color: #d9eee1; border: 1px solid #63917d; background: #15483c; z-index: 1;
  }
  .timeline li:last-child .milestone {
    background: var(--lime); color: var(--pine); border-color: transparent;
    box-shadow: 0 0 0 8px #d2fba410, 0 0 45px #cafa9630;
  }
  .timeline li:not(:last-child)::after {
    content: ''; position: absolute; top: 50%; height: calc(100% + var(--gap));
    left: calc(var(--node) / 2); width: 1px; background: #87ae96;
  }
  .timeline strong { display: block; font-size: clamp(20px, 1.8vw, 26px); letter-spacing: -.03em; line-height: 1.22; }
  .timeline time, .timeline div > span { display: block; color: #b6d6c6; margin-bottom: 4px; font-size: 15px; }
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
