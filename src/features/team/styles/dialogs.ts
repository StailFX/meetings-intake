import styled from '@emotion/styled'
import { replicaTheme as theme } from '../../../theme'

export const DialogStack = styled.div`
  display: grid;
  gap: 18px;
  .tm-dialog-section {
    display: grid;
    gap: 12px;
  }
  .tm-dialog-section + .tm-dialog-section {
    padding-top: 16px;
    border-top: 1px solid ${theme.border};
  }
  .tm-dialog-section h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    color: ${theme.ink};
  }
  .tm-dialog-note {
    margin: 0;
    font-size: 13.5px;
    color: ${theme.muted};
    line-height: 1.45;
  }
  .tm-dialog-warn {
    margin: 0;
    padding: 12px 14px;
    border-radius: 12px;
    background: #fef6e7;
    border: 1px solid #f0d7a6;
    color: #7c4a0c;
    font-size: 13.5px;
    line-height: 1.45;
  }
  .tm-dialog-ok {
    margin: 0;
    font-size: 13.5px;
    color: #196444;
    font-weight: 500;
  }
  .tm-dialog-err {
    margin: 0;
    font-size: 13.5px;
    color: #a52922;
  }
  .tm-dialog-form {
    display: grid;
    gap: 12px;
  }
  .tm-dialog-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
  }
`
