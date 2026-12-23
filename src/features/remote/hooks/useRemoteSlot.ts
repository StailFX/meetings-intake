import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { isReducedMotion } from '../model/mountContext'
import { startRemoteEntry } from '../model/mountLifecycle'
import type { RemoteSlotProps, RemoteWarmEntry, WarmTarget } from '../model/types'
import { flushDirtySubscribers } from '../model/visibilityServices'
import { disposeWarmEntry, syncEntryCallbacks } from '../model/warmCache'

export function useRemoteSlot({ url, title, context, mountKey, warmCache, cacheSlot }: RemoteSlotProps) {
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
      setErrorText(''); setLoadingLeaving(false); setFromLoading(false)
      if (entry.ready) {
        setStatus('ready')
        flushDirtySubscribers(entry.activity)
        return () => { entry.attached = false; entry.activity.active = false; entry.outlet.remove() }
      }
      setStatus('loading')
    } else {
      if (warmTarget && warmTarget.cache.entries.has(warmTarget.slot)) warmTarget.cache.evict(warmTarget.slot)
      setLoadingLeaving(false); setFromLoading(false); setStatus('loading'); setErrorText('')
      entry = startRemoteEntry({
        url, title, signature, context: latestContext.current, retryToken, warmTarget, attached: true,
      })
      host.replaceChildren(entry.outlet)
    }

    const onUpdate = () => {
      if (entry.error) { setErrorText(entry.error); setStatus('error'); return }
      if (entry.ready) {
        if (!isReducedMotion()) { setFromLoading(true); setLoadingLeaving(true) }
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

  const retry = useCallback(() => {
    setRetryState(prev => ({ signature, token: prev.signature === signature ? prev.token + 1 : 1 }))
  }, [signature])

  return { containerRef, status, loadingLeaving, fromLoading, errorText, retry }
}
