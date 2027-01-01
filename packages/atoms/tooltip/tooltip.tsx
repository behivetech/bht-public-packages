import { isValidElement, type ReactElement } from "react";
import * as RadixTooltip from "@radix-ui/react-tooltip";

import "./tooltip.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { tooltip } from "./tooltip.block.web";

/**
 * Shared open delay. Lives here rather than on each caller so tooltips feel the
 * same everywhere — the `title` attribute's roughly-one-second delay is one of
 * the reasons this component exists.
 */
const DELAY_DURATION = 300;

export type TooltipSide = "top" | "right" | "bottom" | "left";

export interface TooltipProps {
  /** Text shown in the tooltip. This is the control's name when the trigger is icon-only. */
  label: string;
  /** Which side of the trigger to place the tooltip on; defaults to "top" */
  side?: TooltipSide;
  /** The element the tooltip describes — rendered as-is via Radix's `asChild` */
  children: ReactElement;
  /** Additional class names to merge with the tooltip content element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof tooltip>;
}

function isDisabled(element: ReactElement): boolean {
  if (!isValidElement(element)) return false;
  const { disabled } = element.props as { disabled?: boolean };
  return disabled === true;
}

/**
 * Names a control on hover and on keyboard focus, built on Radix's `Tooltip`.
 *
 * Mounts its own `Tooltip.Provider`, so a caller never has to add one.
 *
 * Works on a disabled trigger, which a bare Radix tooltip does not: a disabled
 * element fires no pointer events, so the trigger never sees hover or focus.
 * When the child is disabled it is wrapped in a focusable span that carries the
 * listeners instead, and a transparent cover over the child takes the pointer so
 * hover lands on the wrapper. That keeps the explanation reachable at the one moment it
 * matters most — when the control is unavailable and the user wants to know
 * why — including by keyboard, since a disabled control is not focusable.
 */
export const Tooltip = ({
  label,
  side = "top",
  children,
  className,
  styles,
}: TooltipProps) => {
  const [, childProps] = useBlock(tooltip, {}, { styles });

  const disabled = isDisabled(children);

  // The wrapper is deliberately left unlabeled: the disabled control inside
  // keeps its own accessible name, and Radix points the wrapper's
  // `aria-describedby` at the tooltip, so focusing it announces both.
  const trigger = disabled ? (
    <span {...childProps("disabledTrigger")} role="group" tabIndex={0}>
      {children}
    </span>
  ) : (
    children
  );

  return (
    <RadixTooltip.Provider delayDuration={DELAY_DURATION}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{trigger}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            {...childProps("content", { className })}
            side={side}
            sideOffset={6}
          >
            {label}
            <RadixTooltip.Arrow {...childProps("arrow")} />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
};
