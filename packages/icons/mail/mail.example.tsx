import { MailIcon } from "./mail.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const MailIconSizes = () => (
  <>
    <MailIcon size="sm" />
    <MailIcon />
    <MailIcon size="lg" />
    <MailIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedMailIcon = () => <MailIcon titleAccess="Mail" />;
