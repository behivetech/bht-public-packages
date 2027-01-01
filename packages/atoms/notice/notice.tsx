import { type HTMLAttributes, type ReactNode } from "react";

import { Button } from "@behivetech/atoms.button";
import { CloseIcon } from "@behivetech/icons.close";
import "./notice.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { notice } from "./notice.block.web";
import { TONE_KEYS } from "./tone-keys";

export type NoticeTone = "info" | "success" | "warning" | "error";

export interface NoticeProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  /** Additional class names to merge with the component root element */
  className?: string;
  /** Sets the tone stripe and the default live-region role: "info", "success", "warning" or "error"; defaults to "info" */
  tone?: NoticeTone;
  /** Optional bold headline above the message */
  title?: ReactNode;
  /** Leading icon that repeats the tone, so color never carries the meaning alone; decorative, so it is hidden from assistive technology */
  icon?: ReactNode;
  /** Shows a dismiss button that calls this when pressed; omit for a notice that stays. The button shows only with `dismissLabel` too, so it is never unnamed */
  onDismiss?: () => void;
  /** Accessible name of the dismiss button, for example "Dismiss"; needed with `onDismiss` */
  dismissLabel?: string;
  /**
   * Live-region role. Defaults to "alert" for the error tone, which interrupts
   * the reader, and "status" for the others, which waits its turn. Pass
   * "none" for a notice that is already on the page when it loads.
   */
  role?: "alert" | "status" | "none";
  /** The message */
  children?: ReactNode;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof notice>;
}

/**
 * An inline message about the page or a form: one shape for every tone, an
 * accent stripe and an icon for the tone, and the text always in the surface's
 * own text color so each tone keeps its contrast in every brand and scheme.
 * For a transient message that disappears on its own, use `Toast`.
 */
export const Notice = ({
  className,
  tone = "info",
  title,
  icon,
  onDismiss,
  dismissLabel,
  role,
  children,
  styles,
  ...rest
}: NoticeProps) => {
  const [rootProps, childProps] = useBlock(
    notice,
    { [TONE_KEYS[tone]]: true },
    { className, styles },
  );
  // The role is chosen from the tone unless the caller says otherwise.
  const defaultRole = tone === "error" ? "alert" : "status";
  const liveRole = role ?? defaultRole;

  return (
    <div
      {...rest}
      {...rootProps}
      role={liveRole === "none" ? undefined : liveRole}
    >
      {icon !== undefined && (
        <span {...childProps("icon")} aria-hidden="true">
          {icon}
        </span>
      )}
      <div {...childProps("body")}>
        {title !== undefined && <p {...childProps("title")}>{title}</p>}
        <div {...childProps("message")}>{children}</div>
      </div>
      {onDismiss !== undefined && dismissLabel !== undefined && (
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          {...childProps("dismiss")}
          aria-label={dismissLabel}
          onClick={onDismiss}
        >
          <CloseIcon />
        </Button>
      )}
    </div>
  );
};
