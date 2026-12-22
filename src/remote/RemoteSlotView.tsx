import { Button } from '@replica/ui'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { startRemoteEntry } from './mountLifecycle'
import { RemoteSlotSkeleton } from './RemoteSlotSkeleton'
import { ErrorCard, RemoteOutlet, RemoteWrap } from './remoteSlot.styles'
import type { RemoteSlotProps, RemoteWarmEntry, WarmTarget } from './types'
import { flushDirtySubscribers } from './visibilityServices'
import { disposeWarmEntry, syncEntryCallbacks } from './warmCache'

export function RemoteSlot({ url, title, context, mountKey, warmCache, cacheSlot }: RemoteSlotProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const signature = `${url}\0${mountKey}`
  const hasInitialWarmHit = Boolean(
    warmCache &&
    cacheSlot &&
    warmCache.entries.get(cacheSlot)?.signature === signature &&
    warmCache.entries.get(cacheSlot)?.ready,
  )
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(hasInitialWarmHit ? 'ready' : 'loading')
  const [loadingLeaving, setLoadingLeaving] = useState(false)
  const [fromLoading, setFromLoading] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [retryState, setRetryState] = useState<{ signature: string; token: number }>({ signature, token: 0 })
  const retryToken = retryState.signature === signature ? retryState.token : 0
  const latestContext = useRef(context)
  latestContext.current = context

  useEffect(() => {
    if (!loadingLeaving) return
    const timer = window.setTimeout(() => setLoadingLeaving(false), 270)
    return () => window.clearTimeout(timer)
  }, [loadingLeaving])

  useLayoutEffect(() => {
    const host = containerRef.current
    if (!host) return

    const warmTarget: WarmTarget | undefined = warmCache && cacheSlot ? { cache: warmCache, slot: cacheSlot } : undefined
    const existing = warmTarget && retryToken === 0 ? warmTarget.cache.entries.get(warmTarget.slot) : undefined

    let entry: RemoteWarmEntry
    if (existing && existing.signature === signature && !existing.error) {
      entry = existing
      syncEntryCallbacks(entry, latestContext.current)
      entry.attached = true
      entry.activity.active = true
      host.replaceChildren(entry.outlet)
      if (entry.ready) {
        setErrorText('')
        setLoadingLeaving(false)
        setFromLoading(false)
        setStatus('ready')
        flushDirtySubscribers(entry.activity)
        return () => {
          entry.attached = false
          entry.activity.active = false
          entry.outlet.remove()
        }
      }
      setLoadingLeaving(false)
      setFromLoading(false)
      setStatus('loading')
      setErrorText('')
    } else {
      if (warmTarget && warmTarget.cache.entries.has(warmTarget.slot)) {
        warmTarget.cache.evict(warmTarget.slot)
      }
      setLoadingLeaving(false)
      setFromLoading(false)
      setStatus('loading')
      setErrorText('')
      entry = startRemoteEntry({
        url, title, signature, context: latestContext.current, retryToken, warmTarget, attached: true,
      })
      host.replaceChildren(entry.outlet)
    }

    const onUpdate = () => {
      if (entry.error) {
        setErrorText(entry.error)
        setStatus('error')
        return
      }
      if (entry.ready) {
        const reduced =
          typeof window === 'undefined' ||
          typeof window.matchMedia !== 'function' ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (!reduced) {
          setFromLoading(true)
          setLoadingLeaving(true)
        }
        setStatus('ready')
      }
    }
    entry.listeners.add(onUpdate)
    if (entry.ready || entry.error) onUpdate()

    return () => {
      entry.listeners.delete(onUpdate)
      entry.attached = false
      if (warmTarget && entry.ready && warmTarget.cache.entries.get(warmTarget.slot) === entry) {
        entry.activity.active = false
        entry.outlet.remove()
        return
      }
      if (warmTarget && warmTarget.cache.entries.get(warmTarget.slot) === entry) {
        warmTarget.cache.entries.delete(warmTarget.slot)
      }
      disposeWarmEntry(entry)
    }
  }, [url, title, mountKey, retryToken, warmCache, cacheSlot, signature])

  const showLoading = status === 'loading' || loadingLeaving

  return (
    <RemoteWrap className="rs-remote-wrap">
      {showLoading && (
        <RemoteSlotSkeleton cacheSlot={cacheSlot} title={title} status={status} loadingLeaving={loadingLeaving} />
      )}
      {status === 'error' && (
        <ErrorCard role="alert" className="rs-card rs-error">
          <h2>Раздел «{title}» временно недоступен</h2>
          <p>{errorText}</p>
          <Button
            type="button"
            onClick={() =>
              setRetryState((prev) => ({
                signature,
                token: prev.signature === signature ? prev.token + 1 : 1,
              }))
            }
          >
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
