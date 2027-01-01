import { Skeleton } from "./skeleton.js";

/** Lines of text: the last one is shorter. */
export const TextSkeleton = () => <Skeleton lines={3} />;

/** A heading. */
export const HeadingSkeleton = () => <Skeleton variant="heading" />;

/** A block, such as a card or an image. */
export const RectSkeleton = () => <Skeleton variant="rect" />;

/** A circle, such as an avatar. */
export const CircleSkeleton = () => <Skeleton variant="circle" />;

/** A page shaped like the content that is coming; the region says it is busy once. */
export const PageSkeleton = () => (
  <div
    aria-busy="true"
    aria-label="Loading notes"
    role="group"
    style={{ display: "grid", gap: "1rem" }}
  >
    <Skeleton variant="heading" />
    <Skeleton lines={2} />
    <Skeleton variant="rect" />
  </div>
);
