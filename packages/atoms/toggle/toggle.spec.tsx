import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toggle } from "./toggle.js";

describe("Toggle", () => {
  it("renders as a switch role", () => {
    render(<Toggle checked={false} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch")).toBeTruthy();
  });

  it("calls onCheckedChange when clicked", async () => {
    const handleChange = vi.fn();
    render(<Toggle checked={false} onCheckedChange={handleChange} />);
    await userEvent.click(screen.getByRole("switch"));
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it("does not fire onCheckedChange when disabled", async () => {
    const handleChange = vi.fn();
    render(<Toggle disabled checked={false} onCheckedChange={handleChange} />);
    await userEvent.click(screen.getByRole("switch"));
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("passes aria-invalid through to the root element", () => {
    render(
      <Toggle aria-invalid="true" checked={false} onCheckedChange={() => {}} />,
    );
    expect(screen.getByRole("switch").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("adds the --invalid modifier and aria-invalid for the invalid prop", () => {
    render(<Toggle invalid checked={false} onCheckedChange={() => {}} />);
    const el = screen.getByRole("switch");
    expect(el.className).toContain("--invalid");
    expect(el.getAttribute("aria-invalid")).toBe("true");
  });

  it("adds the --invalid modifier for a direct aria-invalid", () => {
    render(
      <Toggle aria-invalid="true" checked={false} onCheckedChange={() => {}} />,
    );
    expect(screen.getByRole("switch").className).toContain("--invalid");
  });

  it("has no --invalid modifier by default", () => {
    render(<Toggle checked={false} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch").className).not.toContain("--invalid");
  });

  it("reflects checked state via data-state", () => {
    render(<Toggle checked={true} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch").getAttribute("data-state")).toBe(
      "checked",
    );
  });

  it("adds --checked and aria-checked when controlled", () => {
    render(<Toggle checked onCheckedChange={() => {}} />);
    const el = screen.getByRole("switch");
    expect(el.className).toContain("--checked");
    expect(el.getAttribute("aria-checked")).toBe("true");
    expect(el.getAttribute("data-state")).toBe("checked");
  });

  it("has no --checked modifier when controlled off", () => {
    render(<Toggle checked={false} onCheckedChange={() => {}} />);
    expect(screen.getByRole("switch").className).not.toContain("--checked");
  });

  it("adds --checked from defaultChecked and drops it when toggled off", async () => {
    const handleChange = vi.fn();
    render(<Toggle defaultChecked onCheckedChange={handleChange} />);
    const el = screen.getByRole("switch");
    expect(el.className).toContain("--checked");
    await userEvent.click(el);
    expect(handleChange).toHaveBeenCalledWith(false);
    expect(el.className).not.toContain("--checked");
    expect(el.getAttribute("aria-checked")).toBe("false");
  });

  it("adds --checked after an uncontrolled click and forwards the change", async () => {
    const handleChange = vi.fn();
    render(<Toggle onCheckedChange={handleChange} />);
    const el = screen.getByRole("switch");
    await userEvent.click(el);
    expect(handleChange).toHaveBeenCalledWith(true);
    expect(el.className).toContain("--checked");
    expect(el.getAttribute("data-state")).toBe("checked");
  });

  it("applies additional className", () => {
    render(
      <Toggle className="custom" checked={false} onCheckedChange={() => {}} />,
    );
    expect(screen.getByRole("switch").className).toContain("custom");
  });

  describe("the focus ring of an invalid toggle", () => {
    const stylesheet = readFileSync(
      join(import.meta.dirname, "toggle.block.css"),
      "utf8",
    );
    const FOCUSED = ".BHT__Toggle:focus-visible {";
    const INVALID = ".BHT__Toggle--invalid.BHT__Toggle {";
    const INVALID_FOCUSED = ".BHT__Toggle--invalid.BHT__Toggle:focus-visible {";
    /** The declarations of the rule that opens with `selector`, on one line. */
    const ruleOf = (selector: string) => {
      const start = stylesheet.indexOf(`  ${selector}`);
      return stylesheet
        .slice(start + selector.length + 2, stylesheet.indexOf("}", start))
        .replace(/\s+/g, " ")
        .trim();
    };

    it("is the ring of a valid one: 3px, primary, 2px away", () => {
      const ring =
        "outline-width: 3px; outline-color: var(--md-sys-color-primary, #64558f); outline-offset: 2px;";
      expect(ruleOf(INVALID_FOCUSED)).toBe(ring);
      expect(ruleOf(FOCUSED)).toBe(
        ring.replace("3px;", "3px; outline-style: solid;"),
      );
    });

    it("is written after the error outline, which would otherwise replace it", () => {
      const invalid = stylesheet.indexOf(`  ${INVALID}`);
      expect(invalid).toBeGreaterThan(-1);
      expect(stylesheet.indexOf(`  ${INVALID_FOCUSED}`)).toBeGreaterThan(
        invalid,
      );
    });
  });
});
