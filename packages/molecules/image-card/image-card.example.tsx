import { ImageCard } from "./image-card.js";

const PLACEHOLDER_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='500'><rect width='400' height='500' fill='%23bc13fe'/></svg>";
const BROKEN_IMAGE = "https://invalid.example/missing.jpg";
/** A card fills its container, so a card shown alone gets a column of a grid's width. */
const SINGLE_CARD = { maxWidth: "16rem" };

/** A linked artwork card: the whole card is one link named by the title. */
export const LinkedImageCard = () => (
  <div style={SINGLE_CARD}>
    <ImageCard
      href="/art/blue-hour"
      media={
        <img
          src={PLACEHOLDER_IMAGE}
          alt="Blue hour on the porch, oil on canvas"
        />
      }
      title="Blue hour on the porch"
      subtitle="Lena Park"
      meta="$480.00"
    />
  </div>
);

/** A static card with a square media box, as for an artist tile. */
export const SquareImageCard = () => (
  <div style={SINGLE_CARD}>
    <ImageCard
      aspectRatio="1/1"
      media={<img src={PLACEHOLDER_IMAGE} alt="Lena Park in her studio" />}
      title="Lena Park"
    />
  </div>
);

/** A 3/2 media box, as for a booking preview. */
export const WideImageCard = () => (
  <div style={SINGLE_CARD}>
    <ImageCard
      aspectRatio="3/2"
      href="/bookings/studio-visit"
      media={<img src={PLACEHOLDER_IMAGE} alt="The studio, morning light" />}
      title="Studio visit"
      subtitle="Saturday, 10:00"
    />
  </div>
);

/** An image that fails to load shows the image icon at the same ratio. */
export const FailedImageCard = () => (
  <div style={SINGLE_CARD}>
    <ImageCard
      media={
        <img src={BROKEN_IMAGE} alt="Hive study no. 3, the garden at dusk" />
      }
      title="Hive study no. 3, the garden at dusk"
      subtitle="Theo Grant"
      meta="$1,250.00"
    />
  </div>
);

/** Cards in a responsive grid row: two across from a 352px container, more as it widens, with a long title and a missing subtitle. */
export const ImageCardGridRow = () => (
  <div
    style={{
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(10.5rem, 1fr))",
      gap: "1rem",
    }}
  >
    <ImageCard
      href="/art/blue-hour"
      media={<img src={PLACEHOLDER_IMAGE} alt="Blue hour on the porch" />}
      title="Blue hour on the porch"
      subtitle="Lena Park"
      meta="$480.00"
    />
    <ImageCard
      href="/art/hive-study-3"
      media={<img src={PLACEHOLDER_IMAGE} alt="Hive study no. 3" />}
      title="Hive study no. 3, the garden at dusk, with a title long enough to clamp"
      subtitle="Theo Grant"
      meta="$1,250.00"
    />
    <ImageCard
      href="/art/morning-wall"
      media={<img src={PLACEHOLDER_IMAGE} alt="Morning wall" />}
      title="Morning wall"
    />
  </div>
);
