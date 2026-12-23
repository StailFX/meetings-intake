import { Global } from '@emotion/react'
import type { ReactNode } from 'react'
import { importGlobalStyles, ImportMainSurface, ImportSurface } from '../styles/primitives'

export function MeetingsLayout({ embedded, children }: { embedded: boolean; children: ReactNode }) {
  const content = (
    <>
      <Global styles={importGlobalStyles} />
      {children}
    </>
  )
  if (embedded) {
    return (
      <ImportSurface className="replica-import" aria-label="Импорт и список встреч">
        {content}
      </ImportSurface>
    )
  }
  return <ImportMainSurface className="replica-import">{content}</ImportMainSurface>
}
