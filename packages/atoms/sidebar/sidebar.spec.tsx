import { render, screen } from "@testing-library/react";
import { Sidebar } from "./sidebar.js";

describe("Sidebar", () => {
  it("renders children", () => {
    render(<Sidebar>Hello</Sidebar>);
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("applies additional className", () => {
    render(<Sidebar className="custom">Content</Sidebar>);
    expect(screen.getByText("Content").className).toContain("custom");
  });
});
