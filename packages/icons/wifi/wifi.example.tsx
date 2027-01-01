import { WifiIcon } from "./wifi.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const WifiIconSizes = () => (
  <>
    <WifiIcon size="sm" />
    <WifiIcon />
    <WifiIcon size="lg" />
    <WifiIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedWifiIcon = () => <WifiIcon titleAccess="Wifi" />;
