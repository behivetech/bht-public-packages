import { render, screen } from "@testing-library/react";
import { PageHeader } from "./page-header.js";

describe("PageHeader", () => {
  it("renders the title as the page heading", () => {
    render(<PageHeader title="Notes" />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Notes" }),
    ).toBeTruthy();
  });

  it("renders the title at the heading level asked for", () => {
    render(<PageHeader title="Notes" headingLevel={2} />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Notes" }),
    ).toBeTruthy();
  });

  it("renders the description, back link and actions when given", () => {
    render(
      <PageHeader
        title="Notes"
        description="All notes"
        back={<a href="/">Back</a>}
        actions={<button>Add</button>}
      />,
    );
    expect(screen.getByText("All notes")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
  });

  it("renders none of the optional parts when omitted", () => {
    const { container } = render(<PageHeader title="Notes" />);
    expect(container.querySelector('[class*="actions"]')).toBeNull();
    expect(container.querySelector('[class*="back"]')).toBeNull();
    expect(container.querySelector('[class*="description"]')).toBeNull();
  });

  it("applies additional className", () => {
    const { container } = render(
      <PageHeader title="Notes" className="custom" />,
    );
    expect(container.firstElementChild?.className).toContain("custom");
  });
});
