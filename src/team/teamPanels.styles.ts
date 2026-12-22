import { css } from '@emotion/react'
import styled from '@emotion/styled'
import { replicaTheme as theme, shimmerKeyframes, viewEnterKeyframes } from '../theme'

export const teamPanelsCss = css`
  .tm-plan-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
  }
  .tm-plan-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    background: #e6f4ea;
    color: #196444;
  }
  .tm-plan-badge[data-plan='free'] { background: #eef1ef; color: #465b53; }
  .tm-plan-usage { display: grid; gap: 8px; }
  .tm-plan-quota { margin: 0; font-size: 14px; color: ${theme.ink}; font-variant-numeric: tabular-nums; }
  .tm-plan-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .tm-plan-card {
    display: grid;
    gap: 6px;
    padding: 14px 16px;
    border-radius: 14px;
    border: 1.5px solid ${theme.border};
    background: #fafcf9;
    text-align: left;
    align-content: start;
    transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
  }
  .tm-plan-card[data-active='true'] {
    border-color: ${theme.pine};
    background: #f2f8f1;
    box-shadow: 0 6px 18px -12px rgba(16, 63, 54, 0.32);
  }
  .tm-plan-card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .tm-plan-card-head strong { font-size: 16px; color: ${theme.ink}; }
  .tm-plan-price { font-size: 13px; font-weight: 650; color: ${theme.pine}; }
  .tm-plan-desc { margin: 0; font-size: 13px; line-height: 1.45; color: ${theme.muted}; }
  .tm-plan-action { margin-top: 6px; justify-self: start; }

  @media (max-width: 780px) {
    .tm-member-row { grid-template-columns: minmax(0, 1fr) auto; }
    .tm-member-actions { grid-column: 1 / -1; justify-content: flex-start; }
  }
  @media (max-width: 680px) {
    gap: 16px;
    .tm-invite-form, .tm-rename-form, .tm-plan-cards { grid-template-columns: minmax(0, 1fr); }
  }
`

export const MembersBody = styled.div<{ $animate?: boolean }>`
  display: grid;
  gap: 20px;
  min-width: 0;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${({ $animate }) =>
      $animate ? `${viewEnterKeyframes} 360ms cubic-bezier(0.22, 0.61, 0.26, 1) backwards` : 'none'};
  }
  @media (max-width: 680px) { gap: 16px; }
`

export const MembersSkeleton = styled.div`
  display: grid;
  gap: 20px;
  min-width: 0;
  @media (max-width: 680px) { gap: 16px; }
`

export const MemberSkeletonRow = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;
  align-items: center;
  border-top: 1px solid ${theme.border};
  padding-top: 20px;
  grid-template-columns: minmax(0, 1fr) 188px 104px;
  > div { display: grid; gap: 6px; min-width: 0; }
  @media (max-width: 680px) {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    padding-top: 16px;
    > div { grid-column: 1 / -1; }
  }
`

export const TeamSkeletonBar = styled.span<{ $w: string; $h: string; $r?: string }>`
  display: block;
  width: ${({ $w }) => $w};
  height: ${({ $h }) => $h};
  border-radius: ${({ $r }) => $r ?? '8px'};
  background: linear-gradient(90deg, #e8efe4 25%, #f4f7f1 50%, #e8efe4 75%);
  background-size: 200% 100%;
  animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  @media (prefers-reduced-motion: reduce) { animation: none !important; }
`

export const MembersErrorBox = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid ${theme.border};
  padding-top: 20px;
`
