import { css } from '@emotion/react'

export const demoMediaStyles = css`
  @media (max-width: 560px) {
    border-radius: 22px;
    .panel { padding: 0 10px 9px; }
    .recording { padding: 6px 9px 16px; }
    .meeting h2 { font-size: 14px; }
    .meeting time { font-size: 12px; }
    button.play { width: 44px; height: 44px; }
    .audio { gap: 12px; margin: 6px 0 10px; min-height: 44px; }
    .audio .wave { height: 40px; }
    blockquote { font-size: clamp(19px, 5.65vw, 25px); }
    .paper { padding: 8px 14px 16px; border-radius: 14px; }
    .paper h3 { font-size: 19px; margin-block: 6px 8px; }
    .meta { gap: 10px; }
    .person { gap: 6px; font-size: 14px; }
    .date button[aria-haspopup] { font-size: 13px; }
    .status { padding-inline: 8px; font-size: 12px; }
    button.source-button, .done-links button { font-size: 13px; }
    .paper button.primary-step { font-size: 14px; padding-inline: 10px; gap: 8px; white-space: normal; }
    .scenarios { gap: 1px; }
    .board li { font-size: 12px; }
    .board-title button { font-size: 13px; }
    .board-title strong { font-size: 14px; }
    .scenarios button { font-size: 13px; padding: 0 3px; }
    & .caption { position: static; margin-top: 14px; font-size: 12px; }
    .source { padding-block: 16px; }
  }
  @media (max-width: 374px) {
    .board-title strong span { display: none; }
    .meeting { flex-wrap: wrap; gap: 0; }
    .meeting time { order: 3; width: 100%; margin-top: -6px; }
    .scenarios { display: grid; grid-template-columns: repeat(2, 1fr); }
    .meta { gap: 3px 6px; }
    .date button[aria-haspopup] { padding-inline: 6px; }
  }
  @media (prefers-reduced-motion: reduce) {
    &[data-explained=true] [data-part]:not([data-part=plain]) { text-decoration: underline; text-underline-offset: .15em; }
    .elapsed { display: none; }
  }
`
