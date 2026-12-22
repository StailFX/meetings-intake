import {
  LoadingLabel,
  SkeletonBar,
  SkeletonCardBox,
  SkeletonEyebrow,
  SkeletonGrid,
  SkeletonHead,
  SkeletonHeading,
  SkeletonLane,
  SkeletonStack,
  SkeletonSubtitle,
} from './remoteSkeleton.styles'
import { LoadingCard, LoadingCardInner } from './remoteSlot.styles'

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
        {cacheSlot === 'board' ? (
          <>
            <SkeletonBar className="rs-skeleton" $width="100%" $height="76px" $radius="16px" />
            <SkeletonBar className="rs-skeleton" $width="100%" $height="58px" $radius="16px" />
            <SkeletonGrid className="rs-skel-grid" $columns={3}>
              {[0, 1, 2].map((col) => (
                <SkeletonLane key={col}>
                  <SkeletonBar className="rs-skeleton" $width="52%" $height="15px" />
                  <SkeletonCardBox>
                    <SkeletonBar className="rs-skeleton" $width="86%" $height="15px" />
                    <SkeletonBar className="rs-skeleton" $width="60%" $height="12px" />
                    <SkeletonBar className="rs-skeleton" $width="44%" $height="26px" $radius="8px" />
                  </SkeletonCardBox>
                  <SkeletonCardBox>
                    <SkeletonBar className="rs-skeleton" $width="78%" $height="15px" />
                    <SkeletonBar className="rs-skeleton" $width="54%" $height="12px" />
                  </SkeletonCardBox>
                </SkeletonLane>
              ))}
            </SkeletonGrid>
          </>
        ) : cacheSlot === 'followup' ? (
          <>
            <SkeletonCardBox>
              <SkeletonBar className="rs-skeleton" $width="42%" $height="14px" />
              <SkeletonBar className="rs-skeleton" $width="100%" $height="38px" $radius="10px" />
            </SkeletonCardBox>
            <SkeletonGrid className="rs-skel-grid" $columns={3}>
              {[0, 1, 2].map((kpi) => (
                <SkeletonCardBox key={kpi}>
                  <SkeletonBar className="rs-skeleton" $width="56px" $height="30px" />
                  <SkeletonBar className="rs-skeleton" $width="64%" $height="13px" />
                </SkeletonCardBox>
              ))}
            </SkeletonGrid>
            <SkeletonCardBox>
              <SkeletonBar className="rs-skeleton" $width="210px" $height="18px" />
              <SkeletonBar className="rs-skeleton" $width="58%" $height="13px" />
            </SkeletonCardBox>
          </>
        ) : cacheSlot === 'protocol' ? (
          <SkeletonGrid className="rs-skel-grid" $asymmetric>
            <SkeletonCardBox>
              <SkeletonBar className="rs-skeleton" $width="46%" $height="20px" />
              <SkeletonBar className="rs-skeleton" $width="78%" $height="14px" />
              <SkeletonBar className="rs-skeleton" $width="100%" $height="58px" $radius="12px" />
              <SkeletonBar className="rs-skeleton" $width="100%" $height="156px" $radius="12px" />
              <SkeletonBar className="rs-skeleton" $width="60%" $height="40px" $radius="10px" />
            </SkeletonCardBox>
            <SkeletonStack>
              <SkeletonCardBox>
                <SkeletonBar className="rs-skeleton" $width="56%" $height="18px" />
                <SkeletonBar className="rs-skeleton" $width="100%" $height="54px" $radius="12px" />
              </SkeletonCardBox>
              <SkeletonCardBox>
                <SkeletonBar className="rs-skeleton" $width="52%" $height="18px" />
                <SkeletonBar className="rs-skeleton" $width="88%" $height="14px" />
                <SkeletonBar className="rs-skeleton" $width="82%" $height="14px" />
                <SkeletonBar className="rs-skeleton" $width="74%" $height="14px" />
              </SkeletonCardBox>
            </SkeletonStack>
          </SkeletonGrid>
        ) : (
          <SkeletonGrid className="rs-skel-grid">
            <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="120px" $radius="14px" />
            <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="120px" $radius="14px" />
          </SkeletonGrid>
        )}
        <LoadingLabel className="rs-muted rs-loading-label">Загружаем раздел «{title}»…</LoadingLabel>
      </LoadingCardInner>
    </LoadingCard>
  )
}
