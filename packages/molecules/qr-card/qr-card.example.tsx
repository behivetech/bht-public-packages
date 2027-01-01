import { QrCard } from "./qr-card.js";

/** An instruction page card: title, blurb, code, printed address and a footer. */
export const BasicQrCard = () => (
  <QrCard
    title="Wi-Fi and the router"
    description="Join the network, then scan to see the full steps and the password."
    url="https://example.com/q/K7M2QX9P"
    footer="Northwind"
  />
);

/** An artwork card with no footer. */
export const ArtworkQrCard = () => (
  <QrCard
    title="Blue hour on the porch"
    description="Oil on canvas by Lena Park. Scan to read about the piece or to buy it."
    url="https://example.com/q/R4TW8NHC"
  />
);

/** With neither description nor footer the code and its address sit in the middle. */
export const MinimalQrCard = () => (
  <QrCard title="Check-out" url="https://example.com/q/R4TW8NHC" />
);

/** A long title and blurb clamp at two and three lines; the address is never cut. */
export const ClampedQrCard = () => (
  <QrCard
    title="Hive study no. 3, the garden at dusk, with an unusually long title that wraps"
    description="Oil on canvas by Lena Park, painted over a single week in the autumn of the year the porch was rebuilt. Scan to read about the piece, its materials and how to buy it."
    url="https://example.com/q/R4TW8NHC"
    footer="Northwind"
  />
);

/** A value that cannot be encoded shows the dashed invalid box, still named for screen readers. */
export const InvalidQrCard = () => (
  <QrCard title="Check-out" url="" label="QR code unavailable for this card" />
);

/** A name above the title, and the compact card that prints four to a Letter sheet. */
export const CompactQrCard = () => (
  <QrCard
    compact
    topName="Northwind"
    title="Wi-Fi and the router"
    description="Join the network, then scan to see the full steps."
    url="https://example.com/q/K7M2QX9P"
    footer="Powered by Northwind"
  />
);
