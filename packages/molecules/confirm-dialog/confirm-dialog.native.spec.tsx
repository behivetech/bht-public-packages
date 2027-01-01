import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { ConfirmDialog } from "./confirm-dialog.native";

const open = (props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) => {
  const onOpenChange = jest.fn();
  const onConfirm = jest.fn();

  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Delete file"
      message="Are you sure?"
      onConfirm={onConfirm}
      {...props}
    />,
  );

  return { onOpenChange, onConfirm };
};

describe("ConfirmDialog (native)", () => {
  it("renders nothing when closed", () => {
    open({ open: false });
    expect(screen.queryByText("Are you sure?")).toBeNull();
    expect(screen.queryByText("Delete file")).toBeNull();
  });

  it("is an alert dialog named by its title, with the message and both actions", () => {
    open();
    // it interrupts to ask for an answer, which is what `alertdialog` says
    expect(screen.getByLabelText("Delete file").props.role).toBe("alertdialog");
    expect(screen.getByText("Are you sure?").type).toBe("Text");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Confirm" })).toBeTruthy();
  });

  it("confirms, then closes", () => {
    const { onConfirm, onOpenChange } = open({ confirmLabel: "Delete" });

    fireEvent.press(screen.getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes on cancel without confirming", () => {
    const { onConfirm, onOpenChange } = open({ cancelLabel: "Keep it" });

    fireEvent.press(screen.getByRole("button", { name: "Keep it" }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes from the close button of the dialog", () => {
    const { onOpenChange } = open();

    fireEvent.press(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("renders a message that is a node as it is", () => {
    open({ message: <Text>Rich message</Text> });
    expect(screen.getByText("Rich message")).toBeTruthy();
  });

  it("draws the danger action in the danger treatment", () => {
    open({ variant: "danger" });
    const flat = screen.getByRole("button", { name: "Confirm" });
    const cancel = screen.getByRole("button", { name: "Cancel" });

    expect(flat.props.style).not.toEqual(cancel.props.style);
  });
});
