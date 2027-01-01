import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Card } from "@behivetech/atoms.card";
import { Modal } from "./modal.js";

describe("Modal", () => {
  it("renders children", () => {
    render(<Modal onClose={() => {}}>Hello</Modal>);
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("renders a title and close button when title is provided", () => {
    render(
      <Modal onClose={() => {}} title="Confirm">
        Content
      </Modal>,
    );
    expect(screen.getByText("Confirm")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });

  it("renders no header when title is omitted", () => {
    render(<Modal onClose={() => {}}>Content</Modal>);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("renders the title in an h3 by default", () => {
    render(
      <Modal onClose={() => {}} title="Confirm">
        Content
      </Modal>,
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "Confirm" }),
    ).toBeTruthy();
  });

  it("renders the title in the heading level given by headingLevel", () => {
    render(
      <Modal onClose={() => {}} title="Confirm" headingLevel={2}>
        Content
      </Modal>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Confirm" }),
    ).toBeTruthy();
  });

  it("calls onClose when the backdrop is clicked", async () => {
    // Modal renders via a Radix Portal, appended to document.body rather than
    // into the render() container, so query from the document instead.
    const onClose = vi.fn();
    render(<Modal onClose={onClose}>Content</Modal>);
    await userEvent.click(
      document.body.querySelector('[class*="backdrop"]') as HTMLElement,
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not call onClose when the panel is clicked", async () => {
    const onClose = vi.fn();
    render(<Modal onClose={onClose}>Content</Modal>);
    await userEvent.click(screen.getByText("Content"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("calls onClose when the close button is clicked", async () => {
    const onClose = vi.fn();
    render(
      <Modal onClose={onClose} title="Confirm">
        Content
      </Modal>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when Escape is pressed", () => {
    const onClose = vi.fn();
    render(<Modal onClose={onClose}>Content</Modal>);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("applies additional className", () => {
    render(
      <Modal onClose={() => {}} className="custom">
        Content
      </Modal>,
    );
    expect(screen.getByRole("dialog").className).toContain("custom");
  });
  describe("fullscreen", () => {
    it("renders the title and a close button without a Card panel", () => {
      render(
        <Modal onClose={() => {}} title="2 of 12" size="fullscreen">
          Content
        </Modal>,
      );
      expect(screen.getByRole("dialog")).toHaveAccessibleName("2 of 12");
      expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
      // The title is a name, not a heading in the page outline.
      expect(screen.queryByRole("heading")).toBeNull();
    });

    it("still renders a close button when title is omitted", () => {
      render(
        <Modal onClose={() => {}} size="fullscreen">
          Content
        </Modal>,
      );
      expect(screen.getByText("Content")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    });

    it("calls onClose on Escape and on the close button", async () => {
      const onClose = vi.fn();
      render(
        <Modal onClose={onClose} title="Viewer" size="fullscreen">
          Content
        </Modal>,
      );
      await userEvent.click(screen.getByRole("button", { name: "Close" }));
      await userEvent.keyboard("{Escape}");
      expect(onClose).toHaveBeenCalledTimes(2);
    });
  });

  describe("footer", () => {
    it("renders the footer after the content, inside the dialog", () => {
      render(
        <Modal
          onClose={() => {}}
          title="Confirm"
          footer={<button>Save</button>}
        >
          Content
        </Modal>,
      );

      const dialog = screen.getByRole("dialog");
      const content = screen.getByText("Content");
      const save = screen.getByRole("button", { name: "Save" });

      expect(dialog).toContainElement(save);
      expect(
        content.compareDocumentPosition(save) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("keeps the footer outside the content element that carries the padding", () => {
      render(
        <Modal
          onClose={() => {}}
          title="Confirm"
          padding="md"
          footer={<button>Save</button>}
        >
          Content
        </Modal>,
      );

      expect(screen.getByText("Content").className).toContain("content");
      expect(
        screen
          .getByText("Content")
          .contains(screen.getByRole("button", { name: "Save" })),
      ).toBe(false);
    });

    it("renders no footer element when the prop is omitted", () => {
      render(
        <Modal onClose={() => {}} title="Confirm">
          Content
        </Modal>,
      );

      expect(document.body.querySelector('[class*="footer"]')).toBeNull();
    });

    it("lets the footer's buttons act", async () => {
      const onSave = vi.fn();

      render(
        <Modal
          onClose={() => {}}
          title="Confirm"
          footer={<button onClick={onSave}>Save</button>}
        >
          Content
        </Modal>,
      );
      await userEvent.click(screen.getByRole("button", { name: "Save" }));

      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  it("names the close button from closeLabel", () => {
    render(
      <Modal onClose={() => {}} title="Confirm" closeLabel="Cerrar">
        Content
      </Modal>,
    );
    expect(screen.getByRole("button", { name: "Cerrar" })).toBeTruthy();
  });

  it("lets onCloseAutoFocus take over where focus returns", async () => {
    const onCloseAutoFocus = vi.fn((event: Event) => event.preventDefault());
    const { unmount } = render(
      <Modal
        onClose={() => {}}
        title="Confirm"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        Content
      </Modal>,
    );
    unmount();
    await vi.waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });

  it("treats a null or false title as no title", () => {
    render(
      <Modal onClose={() => {}} title={false}>
        Content
      </Modal>,
    );
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Dialog");
  });

  it("names a modal with no title from dialogLabel", () => {
    render(
      <Modal onClose={() => {}} dialogLabel="Dialogfeld">
        Content
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Dialogfeld");
  });

  describe("the header lines up with padded content", () => {
    const stylesheet = readFileSync(
      join(import.meta.dirname, "modal.block.css"),
      "utf8",
    );
    /** The declarations of the rule written for exactly `selector`. */
    const ruleOf = (selector: string) =>
      new RegExp(
        `(?:^|\\n)\\s*${selector.replaceAll(".", "\\.")} \\{([^}]*)\\}`,
      ).exec(stylesheet)?.[1] ?? "";
    const panel = () =>
      screen.getByRole("dialog").querySelector(".BHT__Modal__panel");

    it("lets the Card pad its body and line its own header up when there is no footer", () => {
      render(
        <Modal onClose={() => {}} title="Confirm" padding="lg">
          Content
        </Modal>,
      );
      expect(panel()).toHaveClass("BHT__Card--padding-lg");
      expect(screen.getByRole("dialog")).not.toHaveClass(
        "BHT__Modal--padding-lg",
      );
    });

    it.each([
      ["sm", "var(--spacing-3, 0.75rem)"],
      ["md", "var(--spacing-5, 1.25rem)"],
      ["lg", "var(--spacing-8, 2rem)"],
    ] as const)(
      "hands the Card the header's padding with a footer and padding %s, where the content carries the padding",
      (padding, expected) => {
        render(
          <Modal
            onClose={() => {}}
            title="Confirm"
            padding={padding}
            footer={<button>Save</button>}
          >
            Content
          </Modal>,
        );
        // the Card pads nothing, so its header reads the hook the panel sets
        expect(panel()).toHaveClass("BHT__Card--padding-none");
        expect(screen.getByRole("dialog")).toHaveClass(
          `BHT__Modal--padding-${padding}`,
        );
        expect(
          ruleOf(`.BHT__Modal--padding-${padding} .BHT__Modal__panel`),
        ).toContain(`--card-header-padding-inline: ${expected};`);
        expect(
          ruleOf(`.BHT__Modal--padding-${padding} .BHT__Modal__content`),
        ).toContain(`padding: ${expected};`);
      },
    );

    it("keeps a Card inside the content on its own header inset", () => {
      render(
        <Modal
          onClose={() => {}}
          title="Confirm"
          padding="md"
          footer={<button>Save</button>}
        >
          <Card title="Nested">Inner</Card>
        </Modal>,
      );
      // Card's built stylesheet, through the workspace link of the package this one depends on
      const cardCss = readFileSync(
        join(
          import.meta.dirname,
          "node_modules/@behivetech/atoms.card/card.block.css",
        ),
        "utf8",
      );
      const nested = screen.getByText("Nested").closest(".BHT__Card");

      // the panel's value is inherited by everything in it, so the panel's body starts the hook over: the nested
      // card's header falls back to its own 1.5rem, while the panel's header (outside the body) reads the value
      expect(nested?.closest(".BHT__Card__body-padding")).not.toBeNull();
      expect(
        panel()?.querySelector(":scope > .BHT__Card__header"),
      ).not.toBeNull();
      expect(cardCss).toMatch(
        /\.BHT__Card__body-padding \{[^}]*--card-header-padding-inline: initial;/,
      );
    });
  });
});
