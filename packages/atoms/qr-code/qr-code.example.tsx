import { QrCode } from "./qr-code.js";

const VALUE = "https://example.com/q/K7M2QX9P";
const LABEL = "example.com/q/K7M2QX9P";

/** A code at the default size. It is black on white in every theme so it always scans. */
export const BasicQrCode = () => <QrCode value={VALUE} label={LABEL} />;

/** The smallest size, 6rem (1 in), for tight spots. Below this the code is raised to 6rem. */
export const SmallQrCode = () => (
  <QrCode value={VALUE} label={LABEL} size={6} />
);

/** Higher error correction survives scuffs and stickers, at the cost of a denser code. */
export const HighErrorCorrectionQrCode = () => (
  <QrCode value={VALUE} label={LABEL} size={15} errorCorrection="H" />
);

/** An empty value cannot be encoded, so a dashed box of the same size stands in and keeps its label. */
export const InvalidQrCode = () => <QrCode value="" label="Code unavailable" />;
