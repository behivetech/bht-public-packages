import { Avatar } from "./avatar.js";

/** Initials from a name: the first letters of the first two words. */
export const InitialsAvatar = () => <Avatar name="Camp Greenwood" />;

/** A picture; if it fails to load, the initials show instead. `alt` names it for assistive technology. */
export const ImageAvatar = () => (
  <Avatar
    name="Ada Lovelace"
    alt="Ada Lovelace"
    src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8'%3E%3Crect width='8' height='8' fill='%23767'/%3E%3C/svg%3E"
  />
);

/** A broken picture falls back to the initials. */
export const BrokenImageAvatar = () => (
  <Avatar name="Grace Hopper" src="/does-not-exist.png" />
);

/** With no name and no picture, `fallback` shows. */
export const FallbackAvatar = () => <Avatar fallback="?" />;

/** Three sizes. */
export const AvatarSizes = () => (
  <>
    <Avatar name="Sam Small" size="sm" />
    <Avatar name="Mia Medium" size="md" />
    <Avatar name="Leo Large" size="lg" />
  </>
);

/** Circle for people, square for organizations. */
export const AvatarShapes = () => (
  <>
    <Avatar name="Ada Lovelace" shape="circle" />
    <Avatar name="Acme" shape="square" />
  </>
);
