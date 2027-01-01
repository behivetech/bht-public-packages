import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Textarea } from "./textarea.js";

describe("Textarea", () => {
  it("renders as a textbox", () => {
    render(<Textarea />);
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("accepts typed input", async () => {
    render(<Textarea />);
    const field = screen.getByRole("textbox");
    await userEvent.type(field, "hello");
    expect(field).toHaveValue("hello");
  });

  it("is disabled when disabled prop is true", () => {
    render(<Textarea disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("passes aria-invalid through to the root element", () => {
    render(<Textarea aria-invalid="true" />);
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("adds the --invalid modifier and aria-invalid for the invalid prop", () => {
    render(<Textarea invalid />);
    const el = screen.getByRole("textbox");
    expect(el.className).toContain("--invalid");
    expect(el.getAttribute("aria-invalid")).toBe("true");
  });

  it("adds the --invalid modifier for a direct aria-invalid", () => {
    render(<Textarea aria-invalid="true" />);
    expect(screen.getByRole("textbox").className).toContain("--invalid");
  });

  it("has no --invalid modifier by default", () => {
    render(<Textarea />);
    expect(screen.getByRole("textbox").className).not.toContain("--invalid");
  });

  it("defaults to 4 rows", () => {
    render(<Textarea />);
    expect(screen.getByRole("textbox")).toHaveAttribute("rows", "4");
  });

  it("applies additional className", () => {
    render(<Textarea className="custom" />);
    expect(screen.getByRole("textbox").className).toContain("custom");
  });
});
