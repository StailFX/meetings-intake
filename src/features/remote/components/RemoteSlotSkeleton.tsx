import {
  LoadingLabel,
  SkeletonBar,
  SkeletonEyebrow,
  SkeletonHead,
  SkeletonHeading,
  SkeletonSubtitle,
} from '../styles/skeleton'
import { LoadingCard, LoadingCardInner } from '../styles/slot'
import { BoardSkeleton, DefaultSkeleton, FollowupSkeleton, ProtocolSkeleton } from './SkeletonLayouts'

const SECTION_SKELETON_HEAD: Record<string, { eyebrow: string; heading: string; subtitle?: string }> = {
  protocol: {
    eyebrow: 'Реплика / Разбор встречи',
    heading: 'Протокол встречи',
    subtitle: 'Проверьте поручения, решения и открытые вопросы по словам участников.',
  },
  board: {
    eyebrow: 'Реплика / Исполнение',
    heading: 'Доска поручений',
  },
  followup: {
    eyebrow: 'Реплика / Контроль поручений',
    heading: 'Сводка команды',
  },
}

const SKELETON_BY_SLOT = {
  board: BoardSkeleton,
  followup: FollowupSkeleton,
  protocol: ProtocolSkeleton,
} as const

export function RemoteSlotSkeleton({
  cacheSlot,
  title,
  status,
  loadingLeaving,
}: {
  cacheSlot?: string
  title: string
  status: 'loading' | 'ready' | 'error'
  loadingLeaving: boolean
}) {
  const sectionHead = cacheSlot ? SECTION_SKELETON_HEAD[cacheSlot] : undefined
  const SlotSkeleton =
    cacheSlot && cacheSlot in SKELETON_BY_SLOT
      ? SKELETON_BY_SLOT[cacheSlot as keyof typeof SKELETON_BY_SLOT]
      : DefaultSkeleton
  return (
    <LoadingCard
      data-leaving={loadingLeaving && status === 'ready' ? 'true' : undefined}
      role={status === 'loading' ? 'status' : undefined}
      className="rs-loading"
      aria-busy={status === 'loading' ? 'true' : undefined}
      aria-hidden={status === 'ready' ? true : undefined}
    >
      <LoadingCardInner>
        <SkeletonHead className="rs-skel-head">
          {sectionHead ? (
            <>
              <SkeletonEyebrow aria-hidden="true">{sectionHead.eyebrow}</SkeletonEyebrow>
              <SkeletonHeading aria-hidden="true">{sectionHead.heading}</SkeletonHeading>
              {sectionHead.subtitle && <SkeletonSubtitle aria-hidden="true">{sectionHead.subtitle}</SkeletonSubtitle>}
              {cacheSlot === 'followup' && (
                <SkeletonBar className="rs-skeleton" $width="240px" $height="15px" $radius="8px" />
              )}
            </>
          ) : (
            <>
              <SkeletonBar className="rs-skeleton rs-skel-eyebrow" $width="124px" $height="13px" $radius="999px" />
              <SkeletonBar className="rs-skeleton rs-skel-title" $width="240px" $height="30px" />
            </>
          )}
        </SkeletonHead>
        <SlotSkeleton />
        <LoadingLabel className="rs-muted rs-loading-label">Загружаем раздел «{title}»…</LoadingLabel>
      </LoadingCardInner>
    </LoadingCard>
  )
}
