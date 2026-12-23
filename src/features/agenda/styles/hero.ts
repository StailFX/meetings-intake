import { css } from '@emotion/react'
import { replicaTheme, waveBreatheKeyframes } from '../../../theme'

export const agendaHeroStyles = css`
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
`
