import { css } from '@emotion/react'
import { replicaTheme, waveBreatheKeyframes } from '../theme'

export const agendaLayoutStyles = css`
  .replica-agenda .ra-heading {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 24px;
  }

  .replica-agenda .ra-back {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    margin-bottom: 12px;
    font-size: 14px;
    font-weight: 640;
    color: var(--ra-pine);
    text-decoration: underline;
    text-underline-offset: 3px;
    text-decoration-color: rgba(16, 63, 54, 0.35);
    transition: color 0.14s ease, text-decoration-color 0.14s ease;
  }

  .replica-agenda .ra-back:hover {
    color: var(--ra-pine-hover);
    text-decoration-color: var(--ra-pine-hover);
  }

  .replica-agenda .ra-hero {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    margin: 20px 0;
    padding: 28px 32px;
    border-radius: 18px;
    background:
      radial-gradient(circle at 86% 26%, rgba(216, 246, 162, 0.2), transparent 52%),
      linear-gradient(135deg, #0d322b 0%, #13443a 62%, #185145 100%);
    color: white;
    box-shadow: ${replicaTheme.shadows.hero};
  }

  .replica-agenda .ra-hero h2,
  .replica-agenda .ra-hero p {
    max-width: 72%;
    overflow-wrap: anywhere;
  }

  .replica-agenda .ra-hero h2 { font-size: clamp(24px, 3.2vw, 38px); line-height: 1.12; }
  .replica-agenda .ra-hero p { color: #def0df; font-size: 13.5px; margin-bottom: 0; font-variant-numeric: tabular-nums; }

  .replica-agenda .ra-wave {
    display: flex;
    position: absolute;
    inset: 14% 4% 14% auto;
    z-index: -1;
    width: 23%;
    align-items: center;
    justify-content: center;
    gap: clamp(2px, 0.4vw, 5px);
    opacity: 0.78;
  }

  .replica-agenda .ra-wave i {
    flex: 0 1 5px;
    background: linear-gradient(180deg, #d8f6a2 0%, rgba(185, 223, 135, 0.5) 100%);
    border-radius: 6px;
    transform-origin: center;
    animation: ${waveBreatheKeyframes} 4.4s ease-in-out infinite;
  }

  .replica-agenda .ra-wave i:nth-child(2n) { animation-delay: 0.4s; }
  .replica-agenda .ra-wave i:nth-child(3n) { animation-delay: 0.85s; }
  .replica-agenda .ra-wave i:nth-child(5n) { animation-delay: 1.3s; }

  .replica-agenda .ra-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(265px, 0.44fr);
    gap: 20px;
    align-items: start;
  }

  .replica-agenda .ra-stack {
    container-type: inline-size;
    display: grid;
    gap: 20px;
    min-width: 0;
  }

  .replica-agenda .ra-box {
    min-width: 0;
    margin: 0;
    padding: 24px;
    border: 1px solid var(--ra-border);
    border-radius: 16px;
    background: #ffffff;
    box-shadow: var(--ra-shadow);
  }

  .replica-agenda .ra-summary { position: sticky; top: 88px; }

  .replica-agenda legend {
    float: left;
    width: 100%;
    margin: 0 0 16px;
    padding: 0;
    font-size: 20px;
    line-height: 1.25;
    font-weight: 700;
    letter-spacing: -0.03em;
    color: var(--ra-ink);
  }

  .replica-agenda legend + * { clear: both; }
  .replica-agenda .ra-topics:empty { display: none; }
  .replica-agenda .ra-box > p + .ra-topics:empty + .ra-actions { margin-top: 16px; }

  .replica-agenda .ra-meta-fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(208px, 0.65fr) 116px;
    gap: 16px;
  }

  .replica-agenda textarea { resize: none; line-height: 1.55; }
`
