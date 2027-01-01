import { render, screen } from "@testing-library/react";
import { Page } from "./page.js";

describe("Page", () => {
  it("renders children", () => {
    render(<Page>Hello</Page>);
    expect(screen.getByText("Hello")).toBeTruthy();
  });

  it("applies additional className", () => {
    render(<Page className="custom">Content</Page>);
    expect(screen.getByText("Content").className).toContain("custom");
  });

  it("renders title when provided", () => {
    render(<Page title="Test Page">Content</Page>);
    expect(document.title).toBe("Test Page");
  });

  it("renders meta description when provided", () => {
    render(<Page description="A test description">Content</Page>);
    const meta = document.querySelector('meta[name="description"]');
    expect(meta?.getAttribute("content")).toBe("A test description");
  });
});
