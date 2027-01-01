import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { FormField } from "./form-field.js";

describe("FormField", () => {
  it("renders children", () => {
    render(
      <FormField>
        <input />
      </FormField>,
    );
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("applies additional className", () => {
    const { container } = render(
      <FormField className="custom">
        <input />
      </FormField>,
    );
    expect(container.firstElementChild?.className).toContain("custom");
  });

  it("renders no label when omitted", () => {
    const { container } = render(
      <FormField>
        <input />
      </FormField>,
    );
    expect(container.querySelector("label")).toBeNull();
  });

  it("renders the label linked to the control via htmlFor", () => {
    render(
      <FormField label="Email" htmlFor="email-input">
        <input id="email-input" />
      </FormField>,
    );
    expect(screen.getByLabelText("Email")).toBeTruthy();
  });

  it("shows a required marker next to the label", () => {
    render(
      <FormField label="Email" required>
        <input />
      </FormField>,
    );
    expect(screen.getByText("*")).toBeTruthy();
  });

  it("shows the hint when there is no error", () => {
    render(
      <FormField hint="We'll never share this">
        <input />
      </FormField>,
    );
    expect(screen.getByText("We'll never share this")).toBeTruthy();
  });

  it("shows the error instead of the hint when both are present", () => {
    render(
      <FormField hint="We'll never share this" error="Required">
        <input />
      </FormField>,
    );
    expect(screen.getByText("Required")).toBeTruthy();
    expect(screen.queryByText("We'll never share this")).toBeNull();
  });

  it("gives the hint and the error an id built from htmlFor, so a control can describe itself with them", () => {
    const { rerender } = render(
      <FormField htmlFor="email" hint="A hint">
        <input id="email" aria-describedby="email-hint" />
      </FormField>,
    );

    expect(screen.getByText("A hint").id).toBe("email-hint");
    expect(screen.getByRole("textbox").getAttribute("aria-describedby")).toBe(
      screen.getByText("A hint").id,
    );

    rerender(
      <FormField htmlFor="email" error="Required">
        <input id="email" />
      </FormField>,
    );
    expect(screen.getByText("Required").id).toBe("email-error");
  });

  it("sets no id without htmlFor", () => {
    render(
      <FormField hint="A hint">
        <input />
      </FormField>,
    );
    expect(screen.getByText("A hint").id).toBe("");
  });

  it("writes no CSS for the label row, which only the React Native renderer draws", () => {
    const stylesheet = readFileSync(
      join(import.meta.dirname, "form-field.block.css"),
      "utf8",
    );
    const { container } = render(
      <FormField label="Name" required>
        <input />
      </FormField>,
    );

    expect(stylesheet).not.toContain("label-row");
    expect(container.querySelector('[class*="label-row"]')).toBeNull();
    // the web's own label still has its rule
    expect(stylesheet).toContain(".BHT__FormField__label {");
  });
});
