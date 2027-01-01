import { InfoIcon } from "@behivetech/icons.info";
import { CheckIcon } from "@behivetech/icons.check";
import { Notice } from "./notice.js";

/** The default tone, with an icon so the tone never rests on color alone. */
export const InfoNotice = () => (
  <Notice icon={<InfoIcon />} title="Switched organization">
    This tab now shows Camp Greenwood, the organization you chose in another
    tab.
  </Notice>
);

/** A confirmation. Success and info are announced politely (`role="status"`). */
export const SuccessNotice = () => (
  <Notice tone="success" icon={<CheckIcon />}>
    Your changes were saved.
  </Notice>
);

/** A warning that does not block the page. */
export const WarningNotice = () => (
  <Notice tone="warning" icon={<InfoIcon />} title="Offline">
    Notes are kept on this device and retrying.
  </Notice>
);

/** An error is announced at once (`role="alert"`). */
export const ErrorNotice = () => (
  <Notice tone="error" icon={<InfoIcon />} title="Could not save">
    Check your connection and try again.
  </Notice>
);

/** Pass `onDismiss` and `dismissLabel` for a notice the reader can close. */
export const DismissibleNotice = () => (
  <Notice icon={<InfoIcon />} onDismiss={() => {}} dismissLabel="Dismiss">
    A new version of this page is available.
  </Notice>
);
