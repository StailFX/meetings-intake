import { forwardRef, useImperativeHandle } from 'react'
import { useProductShowcase } from '../hooks/useProductShowcase'
import type { ShowcaseProps } from './ShowcaseStepsView'
import { ShowcaseTabsPanel } from './ShowcaseTabsPanel'

export type ShowcaseHandle = { openAgenda: () => void; openSummary: () => void }

export const ProductShowcase = forwardRef<ShowcaseHandle, ShowcaseProps>(function ProductShowcase(props, ref) {
  const showcase = useProductShowcase()

  useImperativeHandle(ref, () => ({
    openAgenda: () => showcase.open('agenda'),
    openSummary: () => showcase.open('digest'),
  }))

  return <ShowcaseTabsPanel {...props} {...showcase} />
})
