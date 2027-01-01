import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Drawer } from "./drawer.js";

// Radix calls `onCloseAutoFocus` on a timer after the drawer unmounts: let it run before reading focus.
const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

// `hidden`: Radix hides the rest of the page from the accessibility tree while a modal dialog is open
const opener = () => screen.getByRole("button", { name: "Open", hidden: true });

/** A page that mounts the drawer itself, as an app does: no Radix trigger. */
const Page = ({ backdrop = true }: { backdrop?: boolean }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {open && (
        <Drawer
          title="Title"
          placement="right"
          backdrop={backdrop}
          onClose={() => setOpen(false)}
        >
          <button onClick={() => setOpen(false)}>Done</button>
        </Drawer>
      )}
    </>
  );
};

/** A page that closes its non-modal panel when a search starts, while the user types outside it. */
const SearchPage = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <input
        aria-label="Search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(false);
        }}
      />
      {open && (
        <Drawer
          title="Props"
          placement="right"
          backdrop={false}
          onClose={() => setOpen(false)}
        >
          Content
        </Drawer>
      )}
    </>
  );
};

/** A page with its own button outside a drawer with no backdrop, which closes the drawer. */
const ToolbarPage = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <button onClick={() => setOpen(false)}>Next step</button>
      {open && (
        <Drawer
          title="Props"
          placement="right"
          backdrop={false}
          onClose={() => setOpen(false)}
        >
          Content
        </Drawer>
      )}
    </>
  );
};

/** A page with text outside a drawer with no backdrop, which deselects the item and closes the drawer when pressed. */
const SelectionPage = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <p onClick={() => setOpen(false)}>Canvas</p>
      {open && (
        <Drawer
          title="Props"
          placement="right"
          backdrop={false}
          onClose={() => setOpen(false)}
        >
          Content
        </Drawer>
      )}
    </>
  );
};

/**
 * A drawer with no backdrop that holds a menu, which is portaled into the body inside Radix's popper wrapper, as a
 * DropdownMenu or a Select is (the drawer's own package has no menu to render); the item closes the drawer.
 */
const MenuPage = () => {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {open && (
        <Drawer
          title="Props"
          placement="right"
          backdrop={false}
          onClose={() => setOpen(false)}
        >
          <button onClick={() => setMenuOpen(true)}>More</button>
          {menuOpen &&
            createPortal(
              <div data-radix-popper-content-wrapper="">
                <div role="menu">
                  <button
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setOpen(false);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>,
              document.body,
            )}
        </Drawer>
      )}
    </>
  );
};

/** A page that closes the drawer and moves focus to a notice, as a failed save does. */
const NoticePage = () => {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (failed) {
      noticeRef.current?.focus();
    }
  }, [failed]);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      {failed && (
        <div role="alert" tabIndex={-1} ref={noticeRef}>
          Not saved
        </div>
      )}
      {open && (
        <Drawer title="Edit" placement="right" onClose={() => setOpen(false)}>
          <button
            onClick={() => {
              setOpen(false);
              setFailed(true);
            }}
          >
            Save
          </button>
        </Drawer>
      )}
    </>
  );
};

describe("Drawer returns focus on close", () => {
  for (const backdrop of [true, false]) {
    const kind = backdrop ? "with a backdrop" : "with no backdrop";

    it(`returns focus to the opener after Escape, ${kind}`, async () => {
      render(<Page backdrop={backdrop} />);
      await userEvent.click(opener());
      await settle();
      expect(opener()).not.toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await settle();
      expect(opener()).toHaveFocus();
    });

    it(`returns focus to the opener after the close button, ${kind}`, async () => {
      render(<Page backdrop={backdrop} />);
      await userEvent.click(opener());
      await settle();
      await userEvent.click(screen.getByRole("button", { name: "Close" }));
      await settle();
      expect(opener()).toHaveFocus();
    });

    it(`returns focus to the opener when the page closes it and focus was lost, ${kind}`, async () => {
      render(<Page backdrop={backdrop} />);
      await userEvent.click(opener());
      await settle();
      await userEvent.click(screen.getByRole("button", { name: "Done" }));
      await settle();
      expect(opener()).toHaveFocus();
    });
  }

  it("returns focus to the opener after a click on the backdrop", async () => {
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

  it("leaves focus in a field outside a non-modal drawer the page closes while the user types", async () => {
    render(<SearchPage />);
    await userEvent.click(opener());
    await settle();
    const search = screen.getByRole("textbox", { name: "Search" });
    await userEvent.click(search);
    await userEvent.type(search, "a");
    await settle();
    await userEvent.keyboard("b");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(search).toHaveFocus();
    expect(search).toHaveValue("ab");
  });

  it("leaves focus alone after a press on page text outside a drawer with no backdrop, which the page closes", async () => {
    render(<SelectionPage />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByText("Canvas"));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener()).not.toHaveFocus();
  });

  it("returns focus to the opener after a choice in a menu opened from inside a drawer with no backdrop", async () => {
    render(<MenuPage />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener()).toHaveFocus();
  });

  it("leaves focus where the page moved it after closing", async () => {
    render(<NoticePage />);
    await userEvent.click(opener());
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await settle();
    expect(screen.getByRole("alert")).toHaveFocus();
  });

  it("lets a caller's onCloseAutoFocus that prevents the default decide", async () => {
    const onCloseAutoFocus = vi.fn((event: Event) => event.preventDefault());
    const { unmount } = render(
      <Drawer
        title="Title"
        placement="right"
        onClose={() => {}}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        Content
      </Drawer>,
    );
    unmount();
    await vi.waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });

  it("leaves focus alone when a press on another control outside a drawer with no backdrop closed it (Safari, iOS)", async () => {
    render(<ToolbarPage />);
    await userEvent.click(opener());
    await settle();
    const next = screen.getByRole("button", { name: "Next step" });
    // a press and a click that move no focus, as Safari and iPhones do for a button
    fireEvent.pointerDown(next);
    fireEvent.click(next);
    await settle();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener()).not.toHaveFocus();
  });
});
