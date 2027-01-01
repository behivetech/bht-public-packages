import { Icon, iconNames } from "./icon.js";

/** Every icon, chosen by name: the list is whatever icon packages exist. */
export const EveryIconByName = () => (
  <>
    {iconNames.map((name) => (
      <Icon key={name} name={name} />
    ))}
  </>
);

/** An icon chosen by name, at two sizes. */
export const IconByName = () => (
  <>
    <Icon name="trash" />
    <Icon name="trash" size="lg" />
  </>
);
