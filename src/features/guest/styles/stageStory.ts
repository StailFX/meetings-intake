import { css } from '@emotion/react'
import { tokens } from '@replica/ui'
import { guestColors, replicaTheme, workspaceColors } from '../../../theme'

export const stageStoryCss = css`
  .access-story {
    display: none;
    @media (min-width: 960px) { display: grid; align-content: center; gap: 0; min-width: 0; }
  }
  .access-kicker {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: ${replicaTheme.lime};
    font-size: 12px;
    font-weight: 660;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    margin-bottom: 20px;
  }
  .access-headline {
    margin: 0;
    font: 700 clamp(44px, 4.4vw, 64px)/1.06 ${tokens.font.sans};
    letter-spacing: -0.052em;
    color: ${workspaceColors.surface.white};
    em { display: block; font: italic 1.1em/1.12 ${tokens.font.serif}; letter-spacing: -0.04em; color: ${replicaTheme.lime}; }
  }
  .access-lead {
    margin: 22px 0 0;
    max-width: 38ch;
    font-size: 16.5px;
    line-height: 1.56;
    color: rgba(214, 232, 224, 0.86);
    text-wrap: pretty;
  }
  .access-steps {
    list-style: none;
    margin: 34px 0 0;
    padding: 2px 0 2px 20px;
    border-left: 1px solid rgba(216, 246, 162, 0.24);
    display: grid;
    gap: 16px;
    max-width: 430px;
  }
  .access-steps li { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 12px; align-items: baseline; }
  .access-step-num { font-size: 11.5px; font-weight: 700; letter-spacing: 0.06em; font-variant-numeric: tabular-nums; color: ${replicaTheme.lime}; }
  .access-step-copy {
    display: grid;
    gap: 2px;
    font-size: 13.5px;
    line-height: 1.45;
    color: rgba(203, 224, 215, 0.78);
    strong { font-size: 14.5px; font-weight: 640; letter-spacing: -0.015em; color: ${guestColors.stage.storyText}; }
  }
`
