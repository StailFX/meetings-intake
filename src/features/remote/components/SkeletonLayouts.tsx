import {
  SkeletonBar,
  SkeletonCardBox,
  SkeletonGrid,
  SkeletonLane,
  SkeletonStack,
} from '../styles/skeleton'

export function BoardSkeleton() {
  return (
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
  )
}

export function FollowupSkeleton() {
  return (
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
  )
}

export function ProtocolSkeleton() {
  return (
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
  )
}

export function DefaultSkeleton() {
  return (
    <SkeletonGrid className="rs-skel-grid">
      <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="120px" $radius="14px" />
      <SkeletonBar className="rs-skeleton rs-skel-block" $width="100%" $height="120px" $radius="14px" />
    </SkeletonGrid>
  )
}
