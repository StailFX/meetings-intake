import { Button } from '@replica/ui'
import { useRemoteSlot } from '../hooks/useRemoteSlot'
import type { RemoteSlotProps } from '../model/types'
import { ErrorCard, RemoteOutlet, RemoteWrap } from '../styles/slot'
import { RemoteSlotSkeleton } from './RemoteSlotSkeleton'

export function RemoteSlot(props: RemoteSlotProps) {
  const { containerRef, status, loadingLeaving, fromLoading, errorText, retry } = useRemoteSlot(props)
  const showLoading = status === 'loading' || loadingLeaving

  return (
    <RemoteWrap className="rs-remote-wrap">
      {showLoading && (
        <RemoteSlotSkeleton
          cacheSlot={props.cacheSlot}
          title={props.title}
          status={status}
          loadingLeaving={loadingLeaving}
        />
      )}
      {status === 'error' && (
        <ErrorCard role="alert" className="rs-card rs-error">
          <h2>Раздел «{props.title}» временно недоступен</h2>
          <p>{errorText}</p>
          <Button type="button" onClick={retry}>
            Повторить загрузку
          </Button>
        </ErrorCard>
      )}
      <RemoteOutlet
        ref={containerRef}
        className="rs-remote-outlet"
        data-pending={status !== 'ready' ? 'true' : undefined}
        data-from-loading={fromLoading ? 'true' : undefined}
        aria-hidden={status !== 'ready' ? true : undefined}
      />
    </RemoteWrap>
  )
}
