import { css } from '@emotion/react'
import { tokens } from '@replica/ui'
import { next, previous } from './heroBase'

export const heroIntroStyles = css`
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
`
