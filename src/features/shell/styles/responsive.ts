import { css } from '@emotion/react'
import { workspaceColors } from '../../../theme'

/*
 * Responsive rules for ShellLayout, Sidebar, SidebarInner, TopBar and
 * MainContent live inside those styled components: Emotion injects their
 * class rules after this <Global>, so same-specificity @media overrides
 * here would lose the cascade.
 */
export const shellResponsiveCss = css`
  @media (max-width: 900px) {
    /* Keep a consistent viewport without reserving a second gutter for overlay scrollbars. */
    html:has(.rs-shell) {
      .rs-shell { --replica-sticky-height: 118px; }
      /* Two sticky navigation rows (118px) plus space for the focus outline. */
      scroll-padding-top: 130px;
      scrollbar-gutter: auto;
      overflow-y: scroll;
    }
    .rs-brand { font-size: 20px; min-height: 44px; padding: 0 2px; }
    .rs-logo { width: 30px; height: 30px; }
    .rs-space, .rs-side-plan, .rs-side-foot { display: none; }
    .rs-mobile-role {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: ${workspaceColors.nav.responsive};
    }
    .rs-mobile-role-picker [role="combobox"] { min-height: 44px; }
    .rs-mobile-role-picker > div { width: min(42vw, 180px); color: var(--rs-ink); }
    .rs-nav-list {
      flex-direction: row;
      min-width: 0;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      scroll-padding-inline: 16px;
      gap: 6px;
      padding-bottom: 2px;
      mask-image: linear-gradient(to right, transparent, black 12px, black calc(100% - 12px), transparent);
      margin-inline: -12px;
      padding-inline: 12px;
      max-width: none;
    }
    .rs-nav-list::-webkit-scrollbar { display: none; }
    .rs-nav-item {
      white-space: nowrap;
      flex-shrink: 0;
      padding: 8px 13px;
      min-height: 44px;
      border-radius: 11px;
      font-size: 13px;
      gap: 7px;
    }
    .rs-nav-item:hover { transform: none; }
    .rs-nav-item:active { transform: scale(0.97); }
    .rs-nav-marker { box-shadow: 0 4px 14px -4px rgba(216, 246, 162, 0.4); }
    .rs-nav-item svg { width: 16px; height: 16px; }
    .rs-source-layout { grid-template-columns: minmax(0, 1fr); }
  }

  @media (max-width: 600px) {
    .rs-nav-full { display: none; }
    .rs-nav-short { display: inline; }
    .rs-nav-item { padding: 8px 11px; gap: 6px; }
    .rs-pagehead { margin-bottom: 20px; }
    .rs-source-layout { gap: 16px; }
    .rs-card { padding: 16px; }
    .rs-mobile-role > span { display: none; }
  }

  @media (prefers-reduced-motion: reduce) {
    .rs-shell .rs-nav-marker { transition: none !important; }
    .rs-stage, .rs-toast, .rs-skeleton, .rs-hero-wave i { animation: none !important; }
    .rs-shell *, .rs-shell *::before, .rs-shell *::after { transition-duration: 0.01ms !important; }
  }
`
