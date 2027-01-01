import { render, screen } from "@testing-library/react";
import { Badge } from "./badge.js";

describe("Badge", () => {
  it("renders children", () => {
    render(<Badge>Published</Badge>);
    expect(screen.getByText("Published")).toBeTruthy();
  });

  it("renders as a span element", () => {
    render(<Badge>Status</Badge>);
    expect(screen.getByText("Status").tagName).toBe("SPAN");
  });

  it("applies additional className", () => {
    render(<Badge className="custom">Label</Badge>);
    expect(screen.getByText("Label").className).toContain("custom");
  });
});
