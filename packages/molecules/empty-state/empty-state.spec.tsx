import { render, screen } from "@testing-library/react";
import { EmptyState } from "./empty-state.js";

describe("EmptyState", () => {
  it("renders the description", () => {
    render(<EmptyState description="No blocks yet." />);
    expect(screen.getByText("No blocks yet.")).toBeTruthy();
  });

  it("applies additional className", () => {
    const { container } = render(
      <EmptyState className="custom" description="Empty" />,
    );
    expect(container.firstElementChild?.className).toContain("custom");
  });

  it("renders no icon element when icon is omitted", () => {
    const { container } = render(<EmptyState description="Empty" />);
    expect(container.querySelector('[class*="icon"]')).toBeNull();
  });

  it("renders the icon when provided", () => {
    render(<EmptyState icon="🧩" description="Empty" />);
    expect(screen.getByText("🧩")).toBeTruthy();
  });

  it("renders action children below the description", () => {
    render(
      <EmptyState description="Empty">
        <button>+ Add Block</button>
      </EmptyState>,
    );
    expect(screen.getByRole("button", { name: "+ Add Block" })).toBeTruthy();
  });
});
