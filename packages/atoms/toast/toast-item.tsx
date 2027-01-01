import { useState } from "react";
import * as RadixToast from "@radix-ui/react-toast";

import "./toast-item.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { toastItem } from "./toast-item.block.web";
import type { ToastAction, ToastVariant } from "./toast.js";

export interface ToastItemProps {
  /** Bold headline text */
  title: string;
  /** Optional supporting text shown below the title */
  description?: string;
  /** Accent stripe: adds `--success`, `--warning` or `--error`; "info" adds no modifier */
  variant?: ToastVariant;
  /** Optional button rendered alongside the dismiss control */
  action?: ToastAction;
  /** Accessible name of the dismiss control, for translation; defaults to "Dismiss" */
  dismissLabel?: string;
  /** Called when Radix closes the toast (timeout, swipe, dismiss) */
  onOpenChange: (open: boolean) => void;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof toastItem>;
}

/**
 * One toast. A block of its own (`BHT__ToastItem`) so `variant` is styled
 * through a modifier instead of a `data-variant` attribute, and so are the
 * open, closed and swipe states Radix would otherwise expose as `data-*`.
 */
export const ToastItem = ({
  title,
  description,
  variant = "info",
  action,
  dismissLabel = "Dismiss",
  onOpenChange,
  styles,
}: ToastItemProps) => {
  // Radix reports open state and swipe progress through callbacks, so the
  // root can carry the matching modifiers instead of `data-state` / `data-swipe`.
  const [open, setOpen] = useState(true);
  const [swipe, setSwipe] = useState<"move" | "end" | null>(null);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    onOpenChange(next);
  };

  const [rootProps, childProps] = useBlock(
    toastItem,
    {
      open,
      closed: !open,
      swiping: swipe === "move",
      swiped: swipe === "end",
      success: variant === "success",
      warning: variant === "warning",
      error: variant === "error",
    },
    { styles },
  );

  return (
    <RadixToast.Root
      {...rootProps}
      open={open}
      onOpenChange={handleOpenChange}
      onSwipeStart={() => setSwipe(null)}
      onSwipeMove={() => setSwipe("move")}
      onSwipeCancel={() => setSwipe(null)}
      onSwipeEnd={() => setSwipe("end")}
    >
      <RadixToast.Title {...childProps("title")}>{title}</RadixToast.Title>
      {description && (
        <RadixToast.Description {...childProps("description")}>
          {description}
        </RadixToast.Description>
      )}
      {action && (
        <RadixToast.Action
          {...childProps("action")}
          altText={action.altText ?? action.label}
          onClick={action.onClick}
        >
          {action.label}
        </RadixToast.Action>
      )}
      <RadixToast.Close {...childProps("close")} aria-label={dismissLabel}>
        ×
      </RadixToast.Close>
    </RadixToast.Root>
  );
};
