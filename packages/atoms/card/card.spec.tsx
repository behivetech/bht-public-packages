import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { Card } from "./card.js";

describe("Card", () => {
  it("renders children", () => {
    const { getByText } = render(<Card>Content</Card>);
    expect(getByText("Content")).toBeTruthy();
  });

  it("applies padding modifier class to the root element", () => {
    const { container } = render(<Card padding="md">Content</Card>);
    expect((container.firstChild as HTMLElement).className).toContain(
      "BHT__Card--padding-md",
    );
  });

  it("merges className prop", () => {
    const { container } = render(<Card className="extra">Content</Card>);
    expect(container.firstChild).toHaveClass("extra");
  });

  it("renders no header when icon, title, and action are all omitted", () => {
    const { container } = render(<Card>Content</Card>);
    expect(container.querySelector('[class*="header"]')).toBeNull();
  });

  it("renders a plain div root when there is no title", () => {
    const { container } = render(<Card icon="🧩">Content</Card>);
    expect(container.firstChild).toBeInstanceOf(HTMLDivElement);
  });

  it("renders a section root, labeled by the title, when a title is given", () => {
    const { container } = render(<Card title="Settings">Content</Card>);
    const root = container.firstChild as HTMLElement;
    expect(root.tagName).toBe("SECTION");
    const labelledBy = root.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy as string)?.textContent).toBe(
      "Settings",
    );
  });

  it("renders title and icon in the header", () => {
    render(
      <Card icon="🧩" title="Settings">
        Content
      </Card>,
    );
    expect(screen.getByText("Settings")).toBeTruthy();
    expect(screen.getByText("🧩")).toBeTruthy();
  });

  it("renders the title in an h3 by default", () => {
    render(<Card title="Settings">Content</Card>);
    expect(
      screen.getByRole("heading", { level: 3, name: "Settings" }),
    ).toBeTruthy();
  });

  it("renders the title in the heading level given by headingLevel", () => {
    render(
      <Card title="Settings" headingLevel={2}>
        Content
      </Card>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Settings" }),
    ).toBeTruthy();
  });

  it("renders the action slot", () => {
    render(
      <Card title="Settings" action={<button>Close</button>}>
        Content
      </Card>,
    );
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });

  it("keeps a static body className regardless of padding value — only the root modifier changes", () => {
    const { container } = render(
      <Card title="Settings" padding="lg">
        Content
      </Card>,
    );
    expect(container.querySelector('[class*="body-padding"]')).toBeTruthy();
    expect((container.firstChild as HTMLElement).className).toContain(
      "BHT__Card--padding-lg",
    );
  });

  it("always wraps children in the body element, even without a header", () => {
    const { container } = render(<Card padding="sm">Content</Card>);
    expect(container.querySelector('[class*="body-padding"]')).toBeTruthy();
  });

  it("renders a static div body when onSelect is omitted", () => {
    const { container } = render(<Card>Content</Card>);
    expect(container.querySelector('[class*="body-padding"]')?.tagName).toBe(
      "DIV",
    );
  });

  it("renders the body as a button and applies the interactive modifier when onSelect is given", () => {
    const { container } = render(<Card onSelect={() => {}}>Content</Card>);
    expect(container.querySelector('[class*="body-padding"]')?.tagName).toBe(
      "BUTTON",
    );
    expect((container.firstChild as HTMLElement).className).toContain(
      "BHT__Card--interactive",
    );
  });

  it("applies the scrollable-body modifier only when scrollableBody is set", () => {
    const { container, rerender } = render(<Card>Content</Card>);
    expect((container.firstChild as HTMLElement).className).not.toContain(
      "BHT__Card--scrollable-body",
    );
    rerender(<Card scrollableBody>Content</Card>);
    expect((container.firstChild as HTMLElement).className).toContain(
      "BHT__Card--scrollable-body",
    );
  });

  it("sets aria-pressed on the interactive body from the pressed prop", () => {
    render(
      <Card onSelect={() => {}} pressed>
        On
      </Card>,
    );
    expect(screen.getByRole("button", { name: "On" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("has no aria-pressed when pressed is not given", () => {
    render(<Card onSelect={() => {}}>Plain</Card>);
    expect(screen.getByRole("button", { name: "Plain" })).not.toHaveAttribute(
      "aria-pressed",
    );
  });

  it("calls onSelect when the interactive body is clicked", async () => {
    const handleSelect = vi.fn();
    render(<Card onSelect={handleSelect}>Content</Card>);
    await userEvent.click(screen.getByRole("button", { name: "Content" }));
    expect(handleSelect).toHaveBeenCalledTimes(1);
  });

  it("passes a click on a header with no action to the body, so the whole card selects", async () => {
    const handleSelect = vi.fn();
    render(
      <Card title="Tile" onSelect={handleSelect}>
        Content
      </Card>,
    );
    await userEvent.click(screen.getByRole("heading", { name: "Tile" }));
    expect(handleSelect).toHaveBeenCalledTimes(1);
    // the body stays the one button: the header adds no second target for the keyboard or a screen reader
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("leaves a header with an action alone, so the action's click does not select the card", async () => {
    const handleSelect = vi.fn();
    const handleEdit = vi.fn();
    render(
      <Card
        title="Tile"
        onSelect={handleSelect}
        action={<button onClick={handleEdit}>Edit</button>}
      >
        Content
      </Card>,
    );
    await userEvent.click(screen.getByRole("heading", { name: "Tile" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(handleEdit).toHaveBeenCalledTimes(1);
    expect(handleSelect).not.toHaveBeenCalled();
  });

  it("still forwards a plain onClick to the root element for non-interactive cards", async () => {
    const handleClick = vi.fn();
    const { container } = render(<Card onClick={handleClick}>Content</Card>);
    await userEvent.click(container.firstChild as HTMLElement);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
