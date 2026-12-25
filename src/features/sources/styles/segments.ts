import styled from '@emotion/styled'
import { resolveTheme, workspaceColors } from '../../../theme'
import { sourcesSurfaceLayoutCss } from './layout'

export const SourcesSurface = styled.section`
  ${sourcesSurfaceLayoutCss}
  /* On direct links the quote needs exact offsets before the first scroll. */
  .rs-segments[data-long] > li {
    content-visibility: auto;
    contain-intrinsic-block-size: auto 120px;
    @media (max-width: 600px) { contain-intrinsic-block-size: auto 190px; }
  }
  .rs-segment-head strong { overflow-wrap: anywhere; }
  .rs-segment-head .rs-seg-focus { min-height: 36px; padding: 6px 12px; margin-left: auto; font-size: 13px; }
  .rs-seg-focus svg { display: block; }
  .rs-search-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 16px; }
  .rs-search-bar > *:first-of-type { flex: 1 1 260px; min-width: 0; }
  .rs-filter-pill {
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    padding: 7px 12px;
    border-radius: 999px;
    border: 1px solid ${workspaceColors.border.pill};
    background: ${workspaceColors.surface.white};
    color: ${workspaceColors.ink.body};
    cursor: pointer;
    white-space: nowrap;
  }
  .rs-filter-pill[aria-pressed='true'] { background: ${workspaceColors.ink.pineActive}; border-color: ${workspaceColors.ink.pineActive}; color: ${workspaceColors.surface.subtle}; }
  .rs-filter-pill:focus-visible { outline: 2px solid ${workspaceColors.ink.focus}; outline-offset: 2px; }
  .rs-seg-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .rs-seg-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    background: ${workspaceColors.status.success.badgeBg};
    color: ${workspaceColors.status.success.badgeInk};
    border: 1px solid ${workspaceColors.status.success.badgeBorder};
  }
  .rs-seg-badge[data-kind='question'] { background: ${workspaceColors.status.warning.questionBg}; color: ${workspaceColors.status.warning.questionInk}; border-color: ${workspaceColors.status.warning.questionBorder}; }
  .rs-seg-badge[data-kind='decision'] { background: ${workspaceColors.status.decision.bg}; color: ${workspaceColors.status.decision.ink}; border-color: ${workspaceColors.status.decision.border}; }
  .rs-seg-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    padding-top: 8px;
    border-top: 1px dashed rgba(16, 63, 54, 0.1);
  }
  .rs-search-results { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
  .rs-search-hit {
    background: ${workspaceColors.surface.white};
    border: 1px solid rgba(16, 63, 54, 0.12);
    border-radius: 14px;
    padding: 16px 18px;
    display: grid;
    gap: 8px;
  }
  .rs-search-hit-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; }
  .rs-decision-item {
    padding: 10px 12px;
    border-radius: 10px;
    background: ${workspaceColors.surface.cardTint};
    border: 1px solid ${workspaceColors.border.card};
    font-size: 13.5px;
    line-height: 1.45;
    color: ${workspaceColors.ink.heading};
  }
  @media (max-width: 600px) {
    .rs-meeting-grid { gap: 16px; }
    .rs-pagehead > button { width: 100%; }
    .rs-segment-head .rs-seg-focus, .rs-segment-head .rs-pill-lime { min-height: 44px; }
  }
`

export const SourceSegmentArticle = styled.article<{ $active?: boolean }>`
  padding: 16px;
  border-radius: ${({ theme }) => resolveTheme(theme).radii.lg};
  border: 1px solid ${({ $active }) => ($active ? workspaceColors.border.active : 'rgba(16, 63, 54, 0.08)')};
  background: ${({ $active }) => ($active ? `linear-gradient(135deg, ${workspaceColors.status.highlight.start} 0%, ${workspaceColors.status.highlight.end} 100%)` : workspaceColors.surface.paper)};
  box-shadow: ${({ $active }) => ($active ? '0 4px 14px -8px rgba(16, 63, 54, 0.22)' : 'none')};
  ${({ $active }) => !$active && `content-visibility: auto; contain-intrinsic-size: auto 92px;`}
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
  &:focus-within { content-visibility: visible; }
  &:hover {
    border-color: ${({ $active }) => ($active ? workspaceColors.border.activeHover : 'rgba(16, 63, 54, 0.18)')};
    background: ${({ $active }) => ($active ? `linear-gradient(135deg, ${workspaceColors.status.highlight.start} 0%, ${workspaceColors.status.highlight.end} 100%)` : workspaceColors.surface.white)};
  }
`
