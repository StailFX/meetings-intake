import { css } from '@emotion/react'
import { replicaTheme, shimmerKeyframes, workspaceColors } from '../../../theme'

export const agendaPickerStyles = css`
  .replica-agenda .ra-summary-actions { display: grid; gap: 8px; margin-top: 20px; }
  .replica-agenda .ra-budget { margin: 20px 0 16px; font-size: 16px; font-variant-numeric: tabular-nums; }
  .replica-agenda .ra-budget strong {
    font-size: 42px;
    line-height: 1;
    letter-spacing: -0.055em;
    color: var(--ra-pine);
  }
  .replica-agenda .ra-balance {
    margin: 12px 0 0;
    color: var(--ra-pine);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .replica-agenda .ra-over {
    padding: 7px 10px;
    border-radius: 10px;
    background: ${workspaceColors.status.warning.pickerBg};
    color: ${replicaTheme.amberDark};
    font-size: 13px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }

  .replica-agenda [role="alert"] { color: ${replicaTheme.red}; font-weight: 560; }
  .replica-agenda #ra-preview { margin-top: 12px; }
  .replica-agenda .ra-skeleton-stack { display: grid; gap: 12px; }
  .replica-agenda .ra-skeleton {
    border-radius: 10px;
    background: linear-gradient(90deg, ${workspaceColors.surface.shimmerBase} 25%, ${workspaceColors.surface.shimmerPeak} 50%, ${workspaceColors.surface.shimmerBase} 75%);
    background-size: 200% 100%;
    animation: ${shimmerKeyframes} 1.45s ease-in-out infinite;
  }
  .replica-agenda .ra-skel-title { width: 52%; height: 28px; }
  .replica-agenda .ra-skel-row { width: 100%; height: 54px; border-radius: 12px; }
  .replica-agenda.ra-embedded { display: block; min-height: 0; margin: 0; background: transparent; }

  .replica-agenda .ra-eyebrow {
    line-height: 1.4;
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--ra-muted);
  }
`
