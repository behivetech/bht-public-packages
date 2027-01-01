import { useState } from "react";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "./confirm-dialog.js";

describe("ConfirmDialog", () => {
  it("renders nothing when closed", () => {
    render(
      <ConfirmDialog
        open={false}
        onOpenChange={() => {}}
        title="Delete file"
        message="Are you sure?"
        onConfirm={() => {}}
      />,
    );
    expect(screen.queryByText("Are you sure?")).toBeNull();
  });

  it("renders the title and message when open", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete file"
        message="Are you sure?"
        onConfirm={() => {}}
      />,
    );
    expect(screen.getByText("Delete file")).toBeTruthy();
    expect(screen.getByText("Are you sure?")).toBeTruthy();
  });

  it("pads the panel, so the message and the actions clear its edges", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete file"
        message="Are you sure?"
        onConfirm={() => {}}
      />,
    );
    expect(document.querySelector(".BHT__Modal__panel")).toHaveClass(
      "BHT__Card--padding-md",
    );
  });

  it("calls onConfirm and closes when the confirm button is clicked", async () => {
    const handleConfirm = vi.fn();
    const handleOpenChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        onOpenChange={handleOpenChange}
        title="Delete file"
        message="Are you sure?"
        onConfirm={handleConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Confirm" }));
    expect(handleConfirm).toHaveBeenCalledTimes(1);
    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it("closes without calling onConfirm when cancel is clicked", async () => {
    const handleConfirm = vi.fn();
    const handleOpenChange = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        onOpenChange={handleOpenChange}
        title="Delete file"
        message="Are you sure?"
        onConfirm={handleConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(handleConfirm).not.toHaveBeenCalled();
    expect(handleOpenChange).toHaveBeenCalledWith(false);
  });

  it("uses custom confirm/cancel labels", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete file"
        message="Are you sure?"
        onConfirm={() => {}}
        confirmLabel="Delete"
        cancelLabel="Keep it"
      />,
    );
    expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Keep it" })).toBeTruthy();
  });
});

describe("ConfirmDialog Cancel contrast", () => {
  it("renders Cancel as a ghost button inside the actions row that sets the label role", () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete file"
        message="Are you sure?"
        onConfirm={() => {}}
      />,
    );
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel.className).toContain("BHT__Button--ghost");
    expect(cancel.parentElement?.className).toContain(
      "BHT__ConfirmDialog__actions",
    );
  });

  it("returns focus to the control that opened it when it is cancelled", async () => {
    const Page = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Delete</button>
          <ConfirmDialog
            open={open}
            onOpenChange={setOpen}
            title="Delete file"
            message="Are you sure?"
            onConfirm={() => {}}
          />
        </>
      );
    };
    render(<Page />);
    const opener = screen.getByRole("button", { name: "Delete" });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    // Radix calls the focus return on a timer after the dialog unmounts
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(opener).toHaveFocus();
  });
});
