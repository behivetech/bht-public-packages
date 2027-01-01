import { type ReactNode } from "react";

import { Modal } from "@behivetech/atoms.modal";
import { Button } from "@behivetech/atoms.button";
import "./confirm-dialog.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { confirmDialog } from "./confirm-dialog.block.web";

export interface ConfirmDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Called when the dialog should close (cancel, confirm, backdrop click, Escape) */
  onOpenChange: (open: boolean) => void;
  /** Dialog title */
  title: string;
  /** Confirmation message/body content */
  message: ReactNode;
  /** Confirm button label; defaults to "Confirm" */
  confirmLabel?: string;
  /** Cancel button label; defaults to "Cancel" */
  cancelLabel?: string;
  /** Called when the confirm button is clicked, before the dialog closes */
  onConfirm: () => void;
  /** Renders the confirm button as a destructive action; defaults to "default" */
  variant?: "default" | "danger";

  /**
   * An override block made with `defineBlock`, typed to this component's children and variants; it wins over the
   * block's own styles. The dialog renders no element of its own around the `Modal`, so a rule on the override's
   * root has nothing to style: restyle the `message` and `actions` children.
   */
  styles?: StylesFor<typeof confirmDialog>;
}

/**
 * A `Modal` pre-wired with a message and confirm/cancel actions, for "are you
 * sure?" moments — e.g. confirming a delete.
 */
export const ConfirmDialog = ({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  variant = "default",
  styles,
}: ConfirmDialogProps) => {
  const [, childProps] = useBlock(confirmDialog, {}, { styles });

  if (!open) return null;

  return (
    <Modal title={title} padding="md" onClose={() => onOpenChange(false)}>
      <p {...childProps("message")}>{message}</p>
      <div {...childProps("actions")}>
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          {cancelLabel}
        </Button>
        <Button
          variant={variant === "danger" ? "danger" : "primary"}
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};
