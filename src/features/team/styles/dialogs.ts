import styled from '@emotion/styled'
import { replicaTheme as theme, workspaceColors } from '../../../theme'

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
    background: ${workspaceColors.status.warning.dialogBg};
    border: 1px solid ${workspaceColors.status.warning.dialogBorder};
    color: ${workspaceColors.status.warning.dialogInk};
    font-size: 13.5px;
    line-height: 1.45;
  }
  .tm-dialog-ok {
    margin: 0;
    font-size: 13.5px;
    color: ${workspaceColors.status.success.ink};
    font-weight: 500;
  }
  .tm-dialog-err {
    margin: 0;
    font-size: 13.5px;
    color: ${workspaceColors.status.danger.text};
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
