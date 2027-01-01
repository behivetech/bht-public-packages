import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Drawer } from "./drawer.js";

describe("Drawer", () => {
  it("renders children", () => {
    render(
      <Drawer onClose={() => {}} placement="right">
        Hello
      </Drawer>,
    );
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("renders a title and close button when title is provided", () => {
    render(
      <Drawer onClose={() => {}} title="Add Block" placement="right">
        Content
      </Drawer>,
    );
    expect(screen.getByText("Add Block")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });

  it("renders no header when title is omitted", () => {
    render(
      <Drawer onClose={() => {}} placement="right">
        Content
      </Drawer>,
    );
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("renders the title in an h3 by default", () => {
    render(
      <Drawer onClose={() => {}} title="Add Block" placement="right">
        Content
      </Drawer>,
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "Add Block" }),
    ).toBeTruthy();
  });

  it("renders the title in the heading level given by headingLevel", () => {
    render(
      <Drawer
        onClose={() => {}}
        title="Add Block"
        headingLevel={2}
        placement="right"
      >
        Content
      </Drawer>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Add Block" }),
    ).toBeTruthy();
  });

  it("calls onClose when the backdrop is clicked", async () => {
    // Drawer renders via a Radix Portal, appended to document.body rather than
    // into the render() container, so query from the document instead.
    const onClose = vi.fn();
    render(
      <Drawer onClose={onClose} placement="right">
        Content
      </Drawer>,
    );
    await userEvent.click(
      document.body.querySelector('[class*="backdrop"]') as HTMLElement,
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not render a backdrop when backdrop is false", () => {
    render(
      <Drawer onClose={() => {}} backdrop={false} placement="right">
        Content
      </Drawer>,
    );
    expect(document.body.querySelector('[class*="backdrop"]')).toBeNull();
  });

  it("does not call onClose when the panel is clicked", async () => {
    const onClose = vi.fn();
    render(
      <Drawer onClose={onClose} placement="right">
        Content
      </Drawer>,
    );
    await userEvent.click(screen.getByText("Content"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("calls onClose when the close button is clicked", async () => {
    const onClose = vi.fn();
    render(
      <Drawer onClose={onClose} title="Add Block" placement="right">
        Content
      </Drawer>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", () => {
    const onClose = vi.fn();
    render(
      <Drawer onClose={onClose} placement="right">
        Content
      </Drawer>,
    );
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("applies additional className", () => {
    render(
      <Drawer onClose={() => {}} className="custom" placement="right">
        Content
      </Drawer>,
    );
    expect(screen.getByRole("dialog").className).toContain("custom");
  });

  it("applies the placement modifier class", () => {
    render(
      <Drawer onClose={() => {}} placement="right">
        Content
      </Drawer>,
    );
    expect(screen.getByRole("dialog").className).toContain(
      "BHT__Drawer--placement-right",
    );
  });

  it("names the close button from closeLabel", () => {
    render(
      <Drawer
        onClose={() => {}}
        title="Add Block"
        closeLabel="Cerrar"
        placement="right"
      >
        Content
      </Drawer>,
    );
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("names a drawer with no title Dialog, or from dialogLabel", () => {
    const { unmount } = render(
      <Drawer onClose={() => {}} placement="right">
        Content
      </Drawer>,
    );

    expect(screen.getByRole("dialog")).toHaveAccessibleName("Dialog");
    unmount();
    render(
      <Drawer onClose={() => {}} dialogLabel="Dialogfeld" placement="right">
        Content
      </Drawer>,
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Dialogfeld");
  });

  describe("Option+Tab (Safari's tab through links)", () => {
    /** A titled drawer with two links after its close button, and a link on the page behind it. */
    const renderWithLinks = (backdrop = true) => {
      const onKeyDown = vi.fn();
      render(
        <>
          <a href="#behind">Behind</a>
          <Drawer
            onClose={() => {}}
            title="Menu"
            placement="right"
            backdrop={backdrop}
            onKeyDown={onKeyDown}
          >
            <a href="#one">One</a>
            <a href="#two">Two</a>
          </Drawer>
        </>,
      );
      return onKeyDown;
    };

    it("wraps from the last link to the close button", async () => {
      renderWithLinks();
      screen.getByRole("link", { name: "Two" }).focus();

      await userEvent.keyboard("{Alt>}{Tab}{/Alt}");

      expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
    });

    it("wraps from the close button back to the last link with Shift", async () => {
      renderWithLinks();
      screen.getByRole("button", { name: "Close" }).focus();

      await userEvent.keyboard("{Alt>}{Shift>}{Tab}{/Shift}{/Alt}");

      expect(screen.getByRole("link", { name: "Two" })).toHaveFocus();
    });

    it("still calls the caller's onKeyDown", async () => {
      const onKeyDown = renderWithLinks();
      screen.getByRole("link", { name: "Two" }).focus();

      await userEvent.keyboard("{Alt>}{Tab}{/Alt}");

      expect(onKeyDown).toHaveBeenCalled();
    });

    it("skips a hidden input and a link that is not drawn at the edge", async () => {
      render(
        <Drawer onClose={() => {}} title="Menu" placement="right">
          <a href="#one">One</a>
          <a href="#gone" hidden>
            Gone
          </a>
          <input type="hidden" name="token" value="x" />
        </Drawer>,
      );
      screen.getByRole("link", { name: "One" }).focus();

      await userEvent.keyboard("{Alt>}{Tab}{/Alt}");
      expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();

      await userEvent.keyboard("{Alt>}{Shift>}{Tab}{/Shift}{/Alt}");
      expect(screen.getByRole("link", { name: "One" })).toHaveFocus();
    });

    it("leaves a drawer without a backdrop untrapped", async () => {
      renderWithLinks(false);
      screen.getByRole("link", { name: "Two" }).focus();

      await userEvent.keyboard("{Alt>}{Tab}{/Alt}");

      expect(screen.getByRole("button", { name: "Close" })).not.toHaveFocus();
    });
  });

  it("hands its padding to the Card, which lines the header up with the body", () => {
    render(
      <Drawer
        onClose={() => {}}
        title="Add Block"
        padding="lg"
        placement="right"
      >
        Content
      </Drawer>,
    );
    expect(
      screen.getByRole("dialog").querySelector(".BHT__Drawer__panel"),
    ).toHaveClass("BHT__Card--padding-lg");
  });
});
