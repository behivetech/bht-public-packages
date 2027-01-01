import type { IconBaseProps } from "@behivetech/icons.base";
import { iconRegistry } from "./icon-registry.js";

/** The name of an icon package, without `@behivetech/icons.`. */
export type IconName = keyof typeof iconRegistry;

/** Every name `Icon` takes, in the order of the icon packages. */
export const iconNames = Object.keys(iconRegistry) as IconName[];

export interface IconProps extends IconBaseProps {
  /** Which icon to render */
  name: IconName;
}

/**
 * Renders any icon by name.
 *
 * Convenient when the icon is chosen at runtime, but the lookup is dynamic, so
 * every glyph is loaded. Import the icon you want where its name is known when
 * you write the code.
 */
export const Icon = ({ name, ...rest }: IconProps) => {
  const Glyph = iconRegistry[name];

  return <Glyph {...rest} />;
};
