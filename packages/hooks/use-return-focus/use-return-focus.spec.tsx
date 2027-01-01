import { useEffect, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  useReturnFocus,
  type UseReturnFocusOptions,
} from "./use-return-focus.js";

// What Radix sends when a dialog unmounts: a cancelable event, after the dialog is gone.
const closeEvent = () => new Event("focus", { cancelable: true });

interface HarnessProps extends UseReturnFocusOptions {
  onCloseAutoFocus?: (event: Event) => void;
}

/** Where the open dialog hands over its handler, as Radix's `Dialog.Content` would hold it. */
const handlerBox: { current: ((event: Event) => void) | null } = {
  current: null,
};

/** A page with an opener, a field and plain text outside a dialog it mounts itself; `close` runs Radix's handler. */
const Harness = ({ onCloseAutoFocus, outsidePressMovesOn }: HarnessProps) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <input aria-label="Field" />
      <p>Page text</p>
      {open && (
        <Dialog
          onCloseAutoFocus={onCloseAutoFocus}
          outsidePressMovesOn={outsidePressMovesOn}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
};

const Dialog = ({
  onCloseAutoFocus,
  outsidePressMovesOn,
  onClose,
}: HarnessProps & { onClose: () => void }) => {
  const returnFocus = useReturnFocus(onCloseAutoFocus, { outsidePressMovesOn });
  useEffect(() => {
    handlerBox.current = returnFocus;
  }, [returnFocus]);
  return (
    <div role="dialog" aria-label="Dialog">
      <button onClick={onClose}>Done</button>
    </div>
  );
};

const opener = () => screen.getByRole("button", { name: "Open" });

/** Opens the dialog the way a browser that does not focus a clicked button does, then closes it. */
const openDialog = () => {
  fireEvent.pointerDown(opener());
  fireEvent.click(opener());
};

const closeDialog = () => {
  const handler = handlerBox.current;
  fireEvent.click(screen.getByRole("button", { name: "Done" }));
  const event = closeEvent();
  handler?.(event);
  return event;
};

describe("useReturnFocus", () => {
  it("focuses the opener when focus was lost on close", () => {
    render(<Harness />);
    openDialog();
    closeDialog();
    expect(opener()).toHaveFocus();
  });

  it("stops Radix's own fallback", () => {
    render(<Harness />);
    openDialog();
    expect(closeDialog().defaultPrevented).toBe(true);
  });

  it("leaves focus where the page put it", () => {
    render(<Harness />);
    openDialog();
    screen.getByLabelText("Field").focus();
    closeDialog();
    expect(screen.getByLabelText("Field")).toHaveFocus();
  });

  it("lets the caller's handler that prevents the default decide", () => {
    render(<Harness onCloseAutoFocus={(event) => event.preventDefault()} />);
    openDialog();
    closeDialog();
    expect(opener()).not.toHaveFocus();
  });

  it("leaves focus alone after a press on another control", () => {
    render(<Harness />);
    openDialog();
    fireEvent.pointerDown(screen.getByLabelText("Field"));
    closeDialog();
    expect(opener()).not.toHaveFocus();
  });

  it("returns focus after a press on page text when the dialog is modal", () => {
    render(<Harness />);
    openDialog();
    fireEvent.pointerDown(screen.getByText("Page text"));
    closeDialog();
    expect(opener()).toHaveFocus();
  });

  it("leaves focus alone after a press on page text outside a dialog with no backdrop", () => {
    render(<Harness outsidePressMovesOn />);
    openDialog();
    fireEvent.pointerDown(screen.getByText("Page text"));
    closeDialog();
    expect(opener()).not.toHaveFocus();
  });

  it("returns focus after a press inside a dialog with no backdrop", () => {
    render(<Harness outsidePressMovesOn />);
    openDialog();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Done" }));
    closeDialog();
    expect(opener()).toHaveFocus();
  });

  it("returns focus after a press on the opener of a dialog with no backdrop", () => {
    render(<Harness outsidePressMovesOn />);
    openDialog();
    fireEvent.pointerDown(opener());
    closeDialog();
    expect(opener()).toHaveFocus();
  });
});
