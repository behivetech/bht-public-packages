import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox } from "./checkbox.js";

describe("Checkbox", () => {
  it("renders as a checkbox role", () => {
    render(<Checkbox />);
    expect(screen.getByRole("checkbox")).toBeTruthy();
  });

  it("calls onCheckedChange when clicked", async () => {
    const handleChange = vi.fn();
    render(<Checkbox onCheckedChange={handleChange} />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it("does not fire onCheckedChange when disabled", async () => {
    const handleChange = vi.fn();
    render(<Checkbox disabled onCheckedChange={handleChange} />);
    await userEvent.click(screen.getByRole("checkbox"));
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("passes aria-invalid through to the root element", () => {
    render(<Checkbox aria-invalid="true" />);
    expect(screen.getByRole("checkbox").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("adds the --invalid modifier and aria-invalid for the invalid prop", () => {
    render(<Checkbox invalid />);
    const el = screen.getByRole("checkbox");
    expect(el.className).toContain("--invalid");
    expect(el.getAttribute("aria-invalid")).toBe("true");
  });

  it("adds the --invalid modifier for a direct aria-invalid", () => {
    render(<Checkbox aria-invalid="true" />);
    expect(screen.getByRole("checkbox").className).toContain("--invalid");
  });

  it("has no --invalid modifier by default", () => {
    render(<Checkbox />);
    expect(screen.getByRole("checkbox").className).not.toContain("--invalid");
  });

  it("sets data-state to indeterminate", () => {
    render(<Checkbox checked="indeterminate" onCheckedChange={() => {}} />);
    expect(screen.getByRole("checkbox").getAttribute("data-state")).toBe(
      "indeterminate",
    );
  });

  it("adds --checked and aria-checked when controlled", () => {
    render(<Checkbox checked onCheckedChange={() => {}} />);
    const el = screen.getByRole("checkbox");
    expect(el.className).toContain("--checked");
    expect(el.getAttribute("aria-checked")).toBe("true");
    expect(el.getAttribute("data-state")).toBe("checked");
  });

  it("adds --checked from defaultChecked and drops it when toggled off", async () => {
    const handleChange = vi.fn();
    render(<Checkbox defaultChecked onCheckedChange={handleChange} />);
    const el = screen.getByRole("checkbox");
    expect(el.className).toContain("--checked");
    expect(el.getAttribute("aria-checked")).toBe("true");
    await userEvent.click(el);
    expect(handleChange).toHaveBeenCalledWith(false);
    expect(el.className).not.toContain("--checked");
    expect(el.getAttribute("aria-checked")).toBe("false");
  });

  it("adds --checked after an uncontrolled click and forwards the change", async () => {
    const handleChange = vi.fn();
    render(<Checkbox onCheckedChange={handleChange} />);
    const el = screen.getByRole("checkbox");
    expect(el.className).not.toContain("--checked");
    await userEvent.click(el);
    expect(handleChange).toHaveBeenCalledWith(true);
    expect(el.className).toContain("--checked");
    expect(el.getAttribute("data-state")).toBe("checked");
  });

  it("keeps a controlled checkbox in step with its prop, not a click", async () => {
    render(<Checkbox checked={false} onCheckedChange={() => {}} />);
    const el = screen.getByRole("checkbox");
    await userEvent.click(el);
    expect(el.className).not.toContain("--checked");
  });

  it("adds --indeterminate when controlled", () => {
    render(<Checkbox checked="indeterminate" onCheckedChange={() => {}} />);
    const el = screen.getByRole("checkbox");
    expect(el.className).toContain("--indeterminate");
    expect(el.className).not.toContain("--checked");
    expect(el.getAttribute("aria-checked")).toBe("mixed");
  });

  it("adds --indeterminate from defaultChecked and draws the dash", () => {
    const { container } = render(<Checkbox defaultChecked="indeterminate" />);
    expect(screen.getByRole("checkbox").className).toContain("--indeterminate");
    expect(container.querySelector("svg path")?.getAttribute("d")).toBe(
      "M1 2H11",
    );
  });

  it("applies additional className", () => {
    render(<Checkbox className="custom" />);
    expect(screen.getByRole("checkbox").className).toContain("custom");
  });
});
