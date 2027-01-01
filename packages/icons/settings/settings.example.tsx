import { SettingsIcon } from "./settings.js";

/** The icon at each size; it takes its color from the surrounding text. */
export const SettingsIconSizes = () => (
  <>
    <SettingsIcon size="sm" />
    <SettingsIcon />
    <SettingsIcon size="lg" />
    <SettingsIcon size="xl" />
  </>
);

/** Named with `titleAccess`, so assistive technology announces it. */
export const NamedSettingsIcon = () => <SettingsIcon titleAccess="Settings" />;
