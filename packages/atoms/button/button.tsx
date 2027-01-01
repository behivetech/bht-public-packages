import { type ButtonHTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import "./button.block.css";
import { button } from "./button.block.web";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonWidth = "auto" | "wide";
export type ButtonAlign = "center" | "start";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Controls the color/style treatment; defaults to primary */
  variant?: ButtonVariant;
  /** Controls the size; defaults to md */
  size?: ButtonSize;
  /** "wide" gives the button a floor of 8.25rem so a short label does not shrink it, for answers set side by side; defaults to "auto", which sizes to the label */
  width?: ButtonWidth;
  /** Where the label sits when the button is wider than it: "center" (the default) or "start", for a button that fills a menu row */
  align?: ButtonAlign;
  /** Shows a spinner and disables the button while an action is in flight */
  loading?: boolean;
  /** Renders the button as a square icon-only control with no visible label spacing */
  iconOnly?: boolean;
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Button label/content */
  children?: React.ReactNode;
  /** Renders the button's props onto its single child element (via Radix `Slot`) instead of a `<button>` */
  asChild?: boolean;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof button>;
}

/**
 * A button with `variant`, `size`, `loading` and `iconOnly` treatments.
 *
 * **Styling hook:** the `ghost` and `secondary` (outlined) variants' label
 * color is read from the `--button-label-color` custom property (default: the
 * `primary` role). A surface where `primary` falls under 4.5:1, such as Dark
 * `surface-container-high` under a brand with a dark `primary`, sets it on its
 * own class, e.g. `--button-label-color: var(--md-sys-color-secondary)`. Inside
 * a `Modal` or `Drawer` set it through their `className` or on a class inside
 * the body: their content portals to `body`, so a wrapper around them never
 * reaches the buttons. `primary` and `danger` ignore it.
 */
export const Button = ({
  variant = "primary",
  size = "md",
  width = "auto",
  align = "center",
  loading = false,
  iconOnly = false,
  disabled,
  className,
  children,
  asChild = false,
  styles,
  ...rest
}: ButtonProps) => {
  const [rootProps, childProps] = useBlock(
    button,
    {
      [variant]: true,
      [size]: true,
      wide: width === "wide",
      alignStart: align === "start",
      loading,
      disabled: !!disabled,
      iconOnly,
    },
    { className, styles },
  );

  const Comp = (asChild ? Slot : "button") as React.ElementType;

  return (
    <Comp {...rest} {...rootProps} disabled={disabled || loading}>
      {asChild ? (
        children
      ) : (
        <>
          {loading && <span {...childProps("spinner")} />}
          <span {...childProps("label")}>{children}</span>
        </>
      )}
    </Comp>
  );
};
