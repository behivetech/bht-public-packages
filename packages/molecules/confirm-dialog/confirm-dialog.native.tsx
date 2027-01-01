import { Button } from "@behivetech/atoms.button";
import { Modal } from "@behivetech/atoms.modal";
import { useBlock, type StylesFor } from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import { Text } from "react-native";
import { confirmDialog } from "./confirm-dialog.block.native";

export interface ConfirmDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Called when the dialog should close (cancel, confirm, a tap on the backdrop, the Android back button) */
  onOpenChange: (open: boolean) => void;
  /** Dialog title; it names the dialog for a screen reader */
  title: string;
  /** Confirmation message/body content */
  message: ReactNode;
  /** Confirm button label; defaults to "Confirm" */
  confirmLabel?: string;
  /** Cancel button label; defaults to "Cancel" */
  cancelLabel?: string;
  /** Called when the confirm button is pressed, before the dialog closes */
  onConfirm: () => void;
  /** Renders the confirm button as a destructive action; defaults to "default" */
  variant?: "default" | "danger";
  /**
   * An override block made with `defineBlock`, typed to this component's children and variants; it wins over the
   * block's own styles. The dialog renders no element of its own around the `Modal`, so a rule on the override's
   * root has nothing to style: restyle the `message` child.
   */
  styles?: StylesFor<typeof confirmDialog>;
}

/**
 * The React Native renderer of ConfirmDialog: the same block and the same props as the web one, drawn in the
 * native `Modal` (the Android back button and a tap on the backdrop close it) with the native `Button`s. It is
 * an `alertdialog`: it interrupts to ask for an answer. The message is drawn inside a `Text`, so pass text or
 * inline nodes.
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

  // the actions are the dialog's footer: it lays them out at the end, below the scrolling content
  const actions = (
    <>
      <Button variant="ghost" onPress={() => onOpenChange(false)}>
        {cancelLabel}
      </Button>
      <Button
        variant={variant === "danger" ? "danger" : "primary"}
        onPress={() => {
          onConfirm();
          onOpenChange(false);
        }}
      >
        {confirmLabel}
      </Button>
    </>
  );

  return open ? (
    <Modal
      title={title}
      role="alertdialog"
      padding="lg"
      footer={actions}
      onClose={() => onOpenChange(false)}
    >
      <Text {...childProps("message")}>{message}</Text>
    </Modal>
  ) : null;
};
