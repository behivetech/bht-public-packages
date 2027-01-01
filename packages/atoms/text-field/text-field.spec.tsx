import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { TextField } from "./text-field.js";

describe("TextField", () => {
  it("renders as a textbox", () => {
    render(<TextField />);
    expect(screen.getByRole("textbox")).toBeTruthy();
  });

  it("accepts typed input", async () => {
    render(<TextField />);
    const field = screen.getByRole("textbox");
    await userEvent.type(field, "hello");
    expect(field).toHaveValue("hello");
  });

  it("does not accept input when disabled", async () => {
    render(<TextField disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
  });

  it("passes aria-invalid through to the root element", () => {
    render(<TextField aria-invalid="true" />);
    expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("adds the --invalid modifier and aria-invalid for the invalid prop", () => {
    render(<TextField invalid />);
    const el = screen.getByRole("textbox");
    expect(el.className).toContain("--invalid");
    expect(el.getAttribute("aria-invalid")).toBe("true");
  });

  it("adds the --invalid modifier for a direct aria-invalid", () => {
    render(<TextField aria-invalid="true" />);
    expect(screen.getByRole("textbox").className).toContain("--invalid");
  });

  it("has no --invalid modifier by default", () => {
    render(<TextField />);
    expect(screen.getByRole("textbox").className).not.toContain("--invalid");
  });

  it("applies additional className", () => {
    render(<TextField className="custom" />);
    expect(screen.getByRole("textbox").className).toContain("custom");
  });

  it("generates an id when none is provided", () => {
    render(<TextField />);
    expect(screen.getByRole("textbox").id).toBeTruthy();
  });

  it("is the bare input, with no wrapper and no button, by default", () => {
    const { container } = render(<TextField aria-label="Name" />);

    expect(container.firstElementChild?.tagName).toBe("INPUT");
    expect(screen.queryByRole("button")).toBeNull();
  });

  describe("icon", () => {
    it("draws the icon inside the field, hidden from assistive technology", () => {
      render(
        <TextField aria-label="Search" icon={<svg data-testid="glass" />} />,
      );
      const field = screen.getByRole("textbox", { name: "Search" });

      expect(field.className).toContain("--with-icon");
      expect(screen.getByTestId("glass").parentElement).toHaveAttribute(
        "aria-hidden",
        "true",
      );
    });
  });

  describe("allowClear", () => {
    it("shows the clear button only while the field has a value", async () => {
      render(<TextField aria-label="Search" allowClear />);

      expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
      await userEvent.type(screen.getByRole("textbox"), "a");
      expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    });

    it("shows it at once for an uncontrolled field that starts with a value", () => {
      render(<TextField aria-label="Search" allowClear defaultValue="x" />);
      expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    });

    it("empties an uncontrolled field, hides the button and keeps focus in the field", async () => {
      const onChange = vi.fn();
      render(<TextField aria-label="Search" allowClear onChange={onChange} />);
      const field = screen.getByRole("textbox");

      await userEvent.type(field, "abc");
      await userEvent.click(screen.getByRole("button", { name: "Clear" }));

      expect(field).toHaveValue("");
      expect(field).toHaveFocus();
      expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          target: expect.objectContaining({ value: "" }),
        }),
      );
    });

    it("clears a controlled field through its onChange", async () => {
      const Controlled = () => {
        const [value, setValue] = useState("hello");

        return (
          <TextField
            aria-label="Search"
            allowClear
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        );
      };
      render(<Controlled />);
      const field = screen.getByRole("textbox");

      await userEvent.click(screen.getByRole("button", { name: "Clear" }));

      expect(field).toHaveValue("");
      expect(field).toHaveFocus();
      expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    });

    it("names the button with clearLabel", () => {
      render(
        <TextField
          allowClear
          clearLabel="Vaciar"
          defaultValue="x"
          aria-label="Buscar"
        />,
      );
      expect(screen.getByRole("button", { name: "Vaciar" })).toBeTruthy();
    });

    it("is not a submit button inside a form", async () => {
      const onSubmit = vi.fn((event) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <TextField aria-label="Search" allowClear defaultValue="x" />
        </form>,
      );

      await userEvent.click(screen.getByRole("button", { name: "Clear" }));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it.each([
      ["disabled", { disabled: true }],
      ["read-only", { readOnly: true }],
    ])("shows no button on a %s field", (_name, props) => {
      render(
        <TextField
          aria-label="Search"
          allowClear
          defaultValue="x"
          {...props}
        />,
      );
      expect(screen.queryByRole("button")).toBeNull();
    });

    it("keeps the same input in the DOM when the button comes and goes", async () => {
      render(<TextField aria-label="Search" allowClear />);
      const field = screen.getByRole("textbox");

      await userEvent.type(field, "a");
      expect(screen.getByRole("textbox")).toBe(field);
      expect(field).toHaveFocus();
    });
  });

  it("hands the input to the ref it is given, with and without the clear button", () => {
    const plain = createRef<HTMLInputElement>();
    const clearable = createRef<HTMLInputElement>();

    render(
      <>
        <TextField aria-label="Plain" {...{ ref: plain }} />
        <TextField aria-label="Clearable" allowClear {...{ ref: clearable }} />
      </>,
    );

    expect(plain.current).toBe(screen.getByRole("textbox", { name: "Plain" }));
    expect(clearable.current).toBe(
      screen.getByRole("textbox", { name: "Clearable" }),
    );
  });
});
