import { render, screen } from "@testing-library/react";
import { PageState } from "./page-state.js";

describe("PageState", () => {
  it("renders the title as a heading with the description and actions", () => {
    render(
      <PageState
        variant="empty"
        title="No notes yet"
        description="Notes you write show up here."
        actions={<button>Add note</button>}
      />,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "No notes yet" }),
    ).toBeTruthy();
    expect(screen.getByText("Notes you write show up here.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add note" })).toBeTruthy();
  });

  it("renders the title at the heading level asked for", () => {
    render(
      <PageState variant="not-found" title="Not found" headingLevel={1} />,
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
  });

  it("announces loading as a status named by the title", () => {
    render(<PageState variant="loading" title="Loading notes" />);
    expect(screen.getByRole("status", { name: "Loading notes" })).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("moves focus to the title of an error", () => {
    render(
      <PageState
        variant="error"
        title="Could not load"
        reference="Reference: 7f3a9c"
      />,
    );
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Could not load" }),
    );
    expect(screen.getByText("Reference: 7f3a9c")).toBeTruthy();
  });

  it("leaves focus alone for the other variants", () => {
    render(<PageState variant="no-access" title="No access" />);
    expect(document.activeElement).toBe(document.body);
  });

  it("hides the icon from assistive technology", () => {
    const { container } = render(
      <PageState variant="empty" title="Empty" icon={<svg />} />,
    );
    expect(container.querySelector("[aria-hidden='true']")).toBeTruthy();
  });

  it("applies the variant modifier and the additional className", () => {
    const { container } = render(
      <PageState variant="error" title="Oops" className="custom" />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("variant-error");
    expect(root.className).toContain("custom");
  });
});
