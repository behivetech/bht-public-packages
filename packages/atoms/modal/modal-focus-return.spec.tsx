import { useEffect, useRef, useState } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Modal } from "./modal.js";

// Radix calls `onCloseAutoFocus` on a timer after the dialog unmounts: let it run before reading focus.
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

// `hidden`: Radix hides the rest of the page from the accessibility tree while a modal dialog is open
const opener = () => screen.getByRole("button", { name: "Open", hidden: true });

/** A page that mounts the modal itself, as an app does: no Radix trigger. */
const Page = ({
  removeOpenerOnClose = false,
}: {
  removeOpenerOnClose?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const [openerShown, setOpenerShown] = useState(true);
  const close = () => {
    setOpen(false);
    if (removeOpenerOnClose) {
      setOpenerShown(false);
    }
  };
  return (
    <>
      {openerShown && <button onClick={() => setOpen(true)}>Open</button>}
      {open && (
        <Modal title="Title" onClose={close}>
          <button onClick={close}>Done</button>
        </Modal>
      )}
    </>
  );
};

/** A page that closes the modal and moves focus to what the modal just made, as a "Save" does. */
const SavingPage = () => {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const itemRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (saved) {
      itemRef.current?.focus();
    }
  }, [saved]);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {saved && (
        <div tabIndex={-1} ref={itemRef}>
          The new item
        </div>
      )}
      {open && (
        <Modal title="New item" onClose={() => setOpen(false)}>
          <button
            onClick={() => {
              setOpen(false);
              setSaved(true);
            }}
          >
            Save
          </button>
        </Modal>
      )}
    </>
  );
};

const NestedPage = () => {
  const [outer, setOuter] = useState(false);
  const [inner, setInner] = useState(false);
  return (
    <>
      <button onClick={() => setOuter(true)}>Open</button>
      {outer && (
        <Modal title="Outer" onClose={() => setOuter(false)}>
          <button onClick={() => setInner(true)}>Open inner</button>
          {inner && (
            <Modal title="Inner" onClose={() => setInner(false)}>
              Inner body
            </Modal>
          )}
        </Modal>
      )}
    </>
  );
};

describe("Modal returns focus on close", () => {
  it("returns focus to the opener after Escape", async () => {
    render(<Page />);
    await userEvent.click(opener());
    await settle();
    expect(opener()).not.toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(opener()).toHaveFocus();
  });

  it("returns focus to the opener after the close button", async () => {
    render(<Page />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await settle();
    expect(opener()).toHaveFocus();
  });

  it("returns focus to the opener after a click outside", async () => {
    render(<Page />);
    await userEvent.click(opener());
    await settle();
    // Radix dismisses on the click that follows a press outside
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener()).toHaveFocus();
  });

  it("returns focus to the opener when the page closes it and focus was lost", async () => {
    render(<Page />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await settle();
    expect(opener()).toHaveFocus();
  });

  it("leaves focus where the page moved it after closing", async () => {
    render(<SavingPage />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    expect(screen.getByText("The new item")).toHaveFocus();
  });

  it("leaves focus on the body when the opener is gone", async () => {
    render(<Page removeOpenerOnClose />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    await settle();
    expect(screen.queryByRole("button", { name: "Open" })).toBeNull();
    expect(document.body).toHaveFocus();
  });

  it("returns focus to the opener inside the outer dialog when a nested one closes", async () => {
    render(<NestedPage />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Open inner" }));
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Open inner" })).toHaveFocus();
  });

  it("finds the opener a pointer pressed when the browser did not focus it (Safari, iOS)", async () => {
    render(<Page />);
    // a press and a click with no focus change, as Safari and Firefox on macOS and iPhones do for a button
    fireEvent.pointerDown(opener());
    expect(document.body).toHaveFocus();
    fireEvent.click(opener());
    await settle();
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(opener()).toHaveFocus();
  });

  it("lets a caller's onCloseAutoFocus that prevents the default decide", async () => {
    const Custom = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          {open && (
            <Modal
              title="Title"
              onClose={() => setOpen(false)}
              onCloseAutoFocus={(event) => event.preventDefault()}
            >
              Content
            </Modal>
          )}
        </>
      );
    };
    render(<Custom />);
    await userEvent.click(opener());
    await settle();
    await userEvent.keyboard("{Escape}");
    await settle();
    expect(opener()).not.toHaveFocus();
  });
});
