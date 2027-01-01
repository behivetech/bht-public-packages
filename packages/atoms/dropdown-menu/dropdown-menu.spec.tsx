import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DropdownMenu } from "./dropdown-menu.js";

const items = [
  { id: "a", label: "Item A" },
  { id: "b", label: "Item B" },
  { id: "c", label: "Item C", disabled: true },
];

describe("DropdownMenu", () => {
  it("renders the trigger", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "Open" })).toBeTruthy();
  });

  it("is closed by default", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
      />,
    );
    expect(screen.queryByText("Item A")).toBeNull();
  });

  it("shows items when open is true", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );
    expect(screen.getByText("Item A")).toBeTruthy();
    expect(screen.getByText("Item B")).toBeTruthy();
  });

  it("calls onSelect with the item id when an item is clicked", async () => {
    const handleSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={handleSelect}
        open
        onOpenChange={() => {}}
      />,
    );
    await user.click(screen.getByText("Item A"));
    expect(handleSelect).toHaveBeenCalledWith("a");
  });

  it("does not call onSelect for a disabled item", async () => {
    const handleSelect = vi.fn();
    const user = userEvent.setup();
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={handleSelect}
        open
        onOpenChange={() => {}}
      />,
    );
    await user.click(screen.getByText("Item C"));
    expect(handleSelect).not.toHaveBeenCalled();
  });

  it("adds the --disabled modifier to a disabled item only", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );
    expect(screen.getByText("Item C").className).toContain("--disabled");
    expect(screen.getByText("Item A").className).not.toContain("--disabled");
  });

  it("adds --open to the content while open, with no data-state selector needed", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );
    const content = screen.getByRole("menu");
    expect(content.className).toContain("--open");
    expect(content.className).not.toContain("--closed");
  });

  it("adds --highlighted to the focused item only", async () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );
    await userEvent.hover(screen.getByText("Item B"));
    expect(screen.getByText("Item B").className).toContain("--highlighted");
    expect(screen.getByText("Item A").className).not.toContain("--highlighted");
  });

  it("tracks its own open state when uncontrolled: --open after click, closed after Escape", async () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect((await screen.findByRole("menu")).className).toContain("--open");

    await userEvent.keyboard("{Escape}");
    await waitFor(() => {
      const menu = screen.queryByRole("menu");
      expect(menu === null || menu.className.includes("--closed")).toBe(true);
    });
  });

  it("shows an item's icon before its label, hidden from assistive technology", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={[{ id: "a", label: "Item A", icon: <b>IconA</b> }]}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );
    const icon = screen.getByText("IconA").parentElement;

    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByRole("menuitem", { name: "Item A" })).toBeTruthy();
  });

  it("makes items with `checked` menuitemradio items and marks the current one", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={[
          { id: "a", label: "Item A", checked: true },
          { id: "b", label: "Item B", checked: false },
        ]}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );

    expect(
      screen
        .getByRole("menuitemradio", { name: "Item A" })
        .getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      screen
        .getByRole("menuitemradio", { name: "Item B" })
        .getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("keeps plain items as menuitems when none is a choice", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={items}
        onSelect={() => {}}
        open
        onOpenChange={() => {}}
      />,
    );

    expect(screen.queryByRole("menuitemradio")).toBeNull();
    expect(screen.getAllByRole("menuitem")).toHaveLength(3);
  });

  it("shows a heading and puts the items that are not choices after a separator", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        heading="Switch"
        items={[
          { id: "a", label: "Item A", checked: true },
          { id: "b", label: "Item B", checked: false },
          { id: "more", label: "More" },
        ]}
        onSelect={() => {}}
        open
      />,
    );
    expect(screen.getByText("Switch")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Switch" })).toBeTruthy();
    expect(screen.getAllByRole("menuitemradio")).toHaveLength(2);
    expect(screen.getByRole("menuitem", { name: "More" })).toBeTruthy();
    expect(screen.getByRole("separator")).toBeTruthy();
  });

  it("draws the check of the current choice with the shared check icon", () => {
    render(
      <DropdownMenu
        trigger={<button>Open</button>}
        items={[
          { id: "a", label: "Item A", checked: true },
          { id: "b", label: "Item B", checked: false },
        ]}
        onSelect={() => {}}
        open
      />,
    );
    const svg = screen
      .getByRole("menuitemradio", { name: "Item A" })
      .querySelector("svg");

    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    // The path of `@behivetech/icons.check`.
    expect(svg?.querySelector("path")?.getAttribute("d")).toBe(
      "M20 6 9 17l-5-5",
    );
  });
});
