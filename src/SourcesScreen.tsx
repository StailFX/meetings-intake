import { SourceDetailView } from './sources/SourceDetailView'
import { SourcesMeetingList } from './sources/SourcesMeetingList'
import { createSourceLinkBuilder, isRevocationStatus, prewarmSources, readReturnRoute, sourcePositionKey } from './sources/sourceFormat'
import type { SourcesCache, SourcesScreenProps } from './sources/types'
import { useSourcesLoader } from './sources/useSourcesLoader'

export { isRevocationStatus, prewarmSources, sourcePositionKey }
export type { SourcesCache }

export function SourcesScreen({
  listPath,
  writable,
  canContribute,
  followupEnabled,
  meetingId,
  segmentId,
  search = window.location.search,
  services,
  navigate,
  cache,
}: SourcesScreenProps) {
  const canCreate = canContribute ?? writable
  const returnTo = readReturnRoute(search)
  const link = createSourceLinkBuilder(returnTo, navigate)
  const loader = useSourcesLoader({ meetingId, segmentId, search, services, cache })

  if (!meetingId) {
    return (
      <SourcesMeetingList
        listPath={listPath}
        writable={writable}
        meetings={loader.meetings}
        error={loader.error}
        hadInitialMeetings={loader.hadInitialMeetings}
        services={services}
        navigate={navigate}
        onRetry={() => void loader.load(Boolean(loader.meetings))}
        link={link}
      />
    )
  }

  return (
    <SourceDetailView
      listPath={listPath}
      writable={writable}
      canCreate={canCreate}
      followupEnabled={followupEnabled}
      segmentId={segmentId}
      returnTo={returnTo}
      source={loader.source}
      evidence={loader.evidence}
      error={loader.error}
      notice={loader.notice}
      activeRef={loader.activeRef}
      services={services}
      cache={cache}
      navigate={navigate}
      link={link}
      onRetry={() => void loader.load(Boolean(loader.source && !loader.evidence.error))}
      onCopyLink={loader.copySegmentLink}
      onCreated={async (msg) => {
        loader.setNotice(msg)
        await loader.load(true, false)
      }}
    />
  )
}
