import { type ReactNode, type Ref, type SVGAttributes } from "react";

import "./icon.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { icon } from "./icon.block.web";

export type IconSize = "sm" | "md" | "lg" | "xl";

export interface IconBaseProps extends SVGAttributes<SVGSVGElement> {
  /** Controls width/height; defaults to md */
  size?: IconSize;
  /** Additional class names to merge with the component root element */
  className?: string;
  /**
   * Accessible name of the icon, rendered as the svg's `<title>`. When set
   * the icon is exposed as an image with this name; without it (and without
   * `aria-label` or `aria-labelledby`) the icon is decorative and hidden from
   * assistive technology. Pass an already translated string.
   */
  titleAccess?: string;
  /** Ref to the root svg element */
  ref?: Ref<SVGSVGElement>;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof icon>;
}

export type IconComponent = (props: IconBaseProps) => ReactNode;

/**
 * Builds an icon component from its glyph geometry, the way MUI's
 * `createSvgIcon` does. Each icon package (`@scope/icons.<name>`) calls this
 * once, and lists this package as a dependency (`workspace:^`), so an app has one
 * factory and one stylesheet however many icons it uses. Mark each call `PURE`
 * (a `#__PURE__` comment) so a bundler can drop an icon nothing uses.
 *
 * @param displayName The component's name in devtools, e.g. `CheckIcon`
 * @param children The svg's geometry: one element or a fragment of them, on a 24 by 24 grid
 * @returns A component taking `IconBaseProps`
 */
export function createIcon(
  displayName: string,
  children: ReactNode,
): IconComponent {
  // React 19 passes `ref` to a function component as an ordinary prop, so
  // there is no `forwardRef` wrapper here; the ref lands on the root svg. Nor is
  // there a `memo`: the glyph is one element built once, and re-rendering an
  // svg of a few nodes costs less than comparing its props.
  const Component = ({
    size = "md",
    className,
    titleAccess,
    ref,
    styles,
    ...rest
  }: IconBaseProps) => {
    // `rootClass` is "BHT__Icon", not "BHT__CreateIcon": this file is the
    // factory, not a component, and every glyph it builds renders as an Icon.
    // A conventions audit keying off the file name will flag this — it is
    // correct as is.
    const [rootProps] = useBlock(icon, { [size]: true }, { className, styles });
    const isLabelled = Boolean(
      titleAccess || rest["aria-label"] || rest["aria-labelledby"],
    );

    // `rest` comes after the defaults so a caller can override any of them
    // (`strokeWidth`, `viewBox`, `aria-hidden`), as with MUI's SvgIcon.
    return (
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
        aria-hidden={isLabelled ? undefined : true}
        role={isLabelled ? "img" : undefined}
        {...rest}
        {...rootProps}
      >
        {children}
        {titleAccess ? <title>{titleAccess}</title> : null}
      </svg>
    );
  };

  Component.displayName = displayName;
  return Component;
}
