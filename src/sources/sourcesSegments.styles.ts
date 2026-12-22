import styled from '@emotion/styled'
import { resolveTheme } from '../theme'
import { sourcesSurfaceLayoutCss } from './sourcesLayout.styles'

export const SourcesSurface = styled.section`
  ${sourcesSurfaceLayoutCss}
  /* On direct links the quote needs exact offsets before the first scroll. */
  .rs-segments[data-long] > li {
    content-visibility: auto;
    contain-intrinsic-block-size: auto 120px;
    @media (max-width: 600px) { contain-intrinsic-block-size: auto 190px; }
  }
  .rs-segment-head strong { overflow-wrap: anywhere; }
  .rs-segment-head .rs-seg-focus {
    min-height: 36px;
    padding: 6px 12px;
    margin-left: auto;
    font-size: 13px;
  }
  .rs-seg-focus svg { display: block; }
  .rs-search-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }
  .rs-search-bar > *:first-of-type { flex: 1 1 260px; min-width: 0; }
  .rs-filter-pill {
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    padding: 7px 12px;
    border-radius: 999px;
    border: 1px solid #d1ddd0;
    background: #ffffff;
    color: #294139;
    cursor: pointer;
    white-space: nowrap;
  }
  .rs-filter-pill[aria-pressed='true'] {
    background: #13463c;
    border-color: #13463c;
    color: #f6faf6;
  }
  .rs-filter-pill:focus-visible { outline: 2px solid #2b7548; outline-offset: 2px; }
  .rs-seg-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .rs-seg-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    background: #eaf4e6;
    color: #1b5737;
    border: 1px solid #c9e1bf;
  }
  .rs-seg-badge[data-kind='question'] { background: #fff5e8; color: #874709; border-color: #f1d4aa; }
  .rs-seg-badge[data-kind='decision'] { background: #eef3f7; color: #264860; border-color: #cbdbe7; }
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
    background: #ffffff;
    border: 1px solid rgba(16, 63, 54, 0.12);
    border-radius: 14px;
    padding: 16px 18px;
    display: grid;
    gap: 8px;
  }
  .rs-search-hit-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 13px;
  }
  .rs-decision-item {
    padding: 10px 12px;
    border-radius: 10px;
    background: #f6f9f4;
    border: 1px solid #dfe9dd;
    font-size: 13.5px;
    line-height: 1.45;
    color: #1c3a32;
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
  border: 1px solid ${({ $active }) => ($active ? '#a9cc84' : 'rgba(16, 63, 54, 0.08)')};
  background: ${({ $active }) =>
    $active ? 'linear-gradient(135deg, #eef6e1 0%, #f5faec 100%)' : '#fbfcf9'};
  box-shadow: ${({ $active }) =>
    $active ? '0 4px 14px -8px rgba(16, 63, 54, 0.22)' : 'none'};
  ${({ $active }) => !$active && `
    content-visibility: auto;
    contain-intrinsic-size: auto 92px;
  `}
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;

  &:focus-within { content-visibility: visible; }
  &:hover {
    border-color: ${({ $active }) => ($active ? '#97bf6e' : 'rgba(16, 63, 54, 0.18)')};
    background: ${({ $active }) =>
      $active ? 'linear-gradient(135deg, #eef6e1 0%, #f5faec 100%)' : '#ffffff'};
  }
`
