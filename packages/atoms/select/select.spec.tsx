import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { Select } from "./select.js";

const options = [
  { label: "Option A", value: "a" },
  { label: "Option B", value: "b" },
  { label: "Option C", value: "c", disabled: true },
];

describe("Select", () => {
  it("renders the trigger as a combobox", () => {
    render(<Select aria-label="Plan" options={options} />);
    expect(screen.getByRole("combobox")).toBeTruthy();
  });

  it("runs the cleanup a consumer's callback ref returns, once, and never calls that ref with null", () => {
    const cleanup = vi.fn();
    const ref = vi.fn<(node: HTMLButtonElement | null) => () => void>(
      () => cleanup,
    );
    const { unmount } = render(
      <Select aria-label="Plan" options={options} ref={ref} />,
    );

    expect(ref.mock.calls).toEqual([[screen.getByRole("combobox")]]);
    expect(cleanup).not.toHaveBeenCalled();
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(1);
  });

  it("calls a callback ref that returns no cleanup with null as it unmounts", () => {
    const ref = vi.fn<(node: HTMLButtonElement | null) => void>();
    const { unmount } = render(
      <Select aria-label="Plan" options={options} ref={ref} />,
    );
    const trigger = screen.getByRole("combobox");

    unmount();
    expect(ref.mock.calls).toEqual([[trigger], [null]]);
  });

  it("clears a consumer's ref object as it unmounts", () => {
    const ref = createRef<HTMLButtonElement>();
    const { unmount } = render(
      <Select aria-label="Plan" options={options} ref={ref} />,
    );

    expect(ref.current).toBe(screen.getByRole("combobox"));
    unmount();
    expect(ref.current).toBeNull();
  });

  it("is a combobox named by its label or by an aria-label", () => {
    render(
      <>
        <label htmlFor="region">Region</label>
        <Select id="region" options={options} />
        <Select aria-label="Plan" options={options} />
      </>,
    );
    expect(screen.getByRole("combobox", { name: "Region" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Plan" })).toBeTruthy();
    // one `role` attribute, the block's, with the value Radix gives
    expect(
      screen.getByRole("combobox", { name: "Plan" }).getAttribute("role"),
    ).toBe("combobox");
  });

  it("warns in development when no name reaches the control, and not when a label or an aria-label does", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    render(
      <>
        <label htmlFor="region">Region</label>
        <Select id="region" options={options} />
        <Select aria-label="Plan" options={options} />
      </>,
    );
    expect(warn).not.toHaveBeenCalled();
    render(<Select options={options} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(
      "BHT__Select has a role that needs an accessible name",
    );
    warn.mockRestore();
  });

  it("renders placeholder text", () => {
    render(
      <Select aria-label="Plan" options={options} placeholder="Pick one" />,
    );
    expect(screen.getByText("Pick one")).toBeTruthy();
  });

  it("passes aria-invalid through to the root element", () => {
    render(<Select aria-label="Plan" options={options} aria-invalid="true" />);
    expect(screen.getByRole("combobox").getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("adds the --invalid modifier and aria-invalid for the invalid prop", () => {
    render(<Select aria-label="Plan" invalid options={options} />);
    const el = screen.getByRole("combobox");
    expect(el.className).toContain("--invalid");
    expect(el.getAttribute("aria-invalid")).toBe("true");
  });

  it("adds the --invalid modifier for a direct aria-invalid", () => {
    render(<Select aria-label="Plan" aria-invalid="true" options={options} />);
    expect(screen.getByRole("combobox").className).toContain("--invalid");
  });

  it("has no --invalid modifier by default", () => {
    render(<Select aria-label="Plan" options={options} />);
    expect(screen.getByRole("combobox").className).not.toContain("--invalid");
  });

  it("marks trigger as disabled", () => {
    render(<Select aria-label="Plan" options={options} disabled />);
    expect(
      screen.getByRole("combobox").getAttribute("data-disabled"),
    ).not.toBeNull();
  });

  it("adds the --disabled modifier to a disabled trigger", () => {
    render(<Select aria-label="Plan" options={options} disabled />);
    expect(screen.getByRole("combobox").className).toContain("--disabled");
  });

  it("adds the --disabled modifier to a disabled option only", async () => {
    render(<Select aria-label="Plan" options={options} />);
    await userEvent.click(screen.getByRole("combobox"));
    const disabled = await screen.findByRole("option", { name: "Option C" });
    expect(disabled.className).toContain("--disabled");
    expect(
      screen.getByRole("option", { name: "Option A" }).className,
    ).not.toContain("--disabled");
  });

  it("adds --placeholder while no value is selected", () => {
    render(
      <Select aria-label="Plan" options={options} placeholder="Pick one" />,
    );
    expect(screen.getByRole("combobox").className).toContain("--placeholder");
  });

  it("has no --placeholder with a controlled value", () => {
    render(
      <Select
        aria-label="Plan"
        options={options}
        value="a"
        onValueChange={() => {}}
      />,
    );
    expect(screen.getByRole("combobox").className).not.toContain(
      "--placeholder",
    );
  });

  it("has no --placeholder with a defaultValue", () => {
    render(<Select aria-label="Plan" options={options} defaultValue="b" />);
    expect(screen.getByRole("combobox").className).not.toContain(
      "--placeholder",
    );
  });

  it("drops --placeholder after selecting an option", async () => {
    const handleChange = vi.fn();
    render(
      <Select
        aria-label="Plan"
        options={options}
        onValueChange={handleChange}
      />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger.className).toContain("--placeholder");
    await userEvent.click(trigger);
    await userEvent.click(
      await screen.findByRole("option", { name: "Option A" }),
    );
    expect(handleChange).toHaveBeenCalledWith("a");
    expect(trigger.className).not.toContain("--placeholder");
  });

  it("adds --open to the trigger while open and removes it after", async () => {
    render(<Select aria-label="Plan" options={options} />);
    const trigger = screen.getByRole("combobox");
    expect(trigger.className).not.toContain("--open");
    await userEvent.click(trigger);
    await screen.findByRole("option", { name: "Option A" });
    expect(trigger.className).toContain("--open");
    expect(trigger.getAttribute("data-state")).toBe("open");
    await userEvent.click(screen.getByRole("option", { name: "Option A" }));
    expect(trigger.className).not.toContain("--open");
  });

  it("adds --open to the popup while open", async () => {
    render(<Select aria-label="Plan" options={options} />);
    await userEvent.click(screen.getByRole("combobox"));
    const listbox = await screen.findByRole("listbox");
    expect(listbox.className).toContain("--open");
  });

  it("adds --highlighted to the focused option only", async () => {
    render(<Select aria-label="Plan" options={options} />);
    await userEvent.click(screen.getByRole("combobox"));
    await screen.findByRole("option", { name: "Option A" });
    await userEvent.hover(screen.getByRole("option", { name: "Option B" }));
    expect(
      screen.getByRole("option", { name: "Option B" }).className,
    ).toContain("--highlighted");
    expect(
      screen.getByRole("option", { name: "Option A" }).className,
    ).not.toContain("--highlighted");
  });

  it("adds --selected to the chosen option only", async () => {
    render(<Select aria-label="Plan" options={options} defaultValue="b" />);
    await userEvent.click(screen.getByRole("combobox"));
    const selected = await screen.findByRole("option", { name: "Option B" });
    expect(selected.className).toContain("--selected");
    expect(selected.getAttribute("data-state")).toBe("checked");
    expect(
      screen.getByRole("option", { name: "Option A" }).className,
    ).not.toContain("--selected");
  });

  it("moves --selected to a newly chosen option", async () => {
    render(<Select aria-label="Plan" options={options} />);
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Option A" }),
    );
    await userEvent.click(screen.getByRole("combobox"));
    expect(
      (await screen.findByRole("option", { name: "Option A" })).className,
    ).toContain("--selected");
  });

  it("keeps the modifiers in step with Radix when a controlled value becomes undefined", async () => {
    const { rerender } = render(
      <Select
        aria-label="Plan"
        options={options}
        value="a"
        onValueChange={() => {}}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Option B" }),
    );
    rerender(
      <Select
        aria-label="Plan"
        options={options}
        value={undefined}
        onValueChange={() => {}}
      />,
    );
    const trigger = screen.getByRole("combobox");
    expect(trigger.className).toContain("--placeholder");
    expect(trigger.hasAttribute("data-placeholder")).toBe(true);
    await userEvent.click(trigger);
    const optionB = await screen.findByRole("option", { name: "Option B" });
    expect(optionB.className).not.toContain("--selected");
    expect(optionB.getAttribute("data-state")).toBe("unchecked");
  });

  it("applies additional className", () => {
    render(<Select aria-label="Plan" options={options} className="custom" />);
    expect(screen.getByRole("combobox").className).toContain("custom");
  });

  it("opens and shows options when clicked", async () => {
    render(<Select aria-label="Plan" options={options} />);
    await userEvent.click(screen.getByRole("combobox"));
    expect(
      await screen.findByRole("option", { name: "Option A" }),
    ).toBeTruthy();
    expect(screen.getByRole("option", { name: "Option B" })).toBeTruthy();
  });

  it("calls onValueChange when an option is selected", async () => {
    const handleChange = vi.fn();
    render(
      <Select
        aria-label="Plan"
        options={options}
        onValueChange={handleChange}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(
      await screen.findByRole("option", { name: "Option A" }),
    );
    expect(handleChange).toHaveBeenCalledWith("a");
  });

  describe("swatch", () => {
    const swatchOptions = [
      { label: "Brand", value: "brand", swatch: <i data-testid="swatch" /> },
      { label: "Plain", value: "plain" },
    ];

    it("shows a swatch before the label of an option that has one, hidden from assistive technology", async () => {
      render(<Select aria-label="Plan" options={swatchOptions} />);
      await userEvent.click(screen.getByRole("combobox"));
      const option = await screen.findByRole("option", { name: "Brand" });
      const swatch = option.querySelector('[data-testid="swatch"]');

      expect(swatch).toBeTruthy();
      expect(swatch?.parentElement?.getAttribute("aria-hidden")).toBe("true");
    });

    it("names an option by its label alone, not its swatch", async () => {
      render(<Select aria-label="Plan" options={swatchOptions} />);
      await userEvent.click(screen.getByRole("combobox"));

      expect(await screen.findByRole("option", { name: "Brand" })).toBeTruthy();
    });

    it("renders an option without a swatch exactly as before", async () => {
      render(<Select aria-label="Plan" options={swatchOptions} />);
      await userEvent.click(screen.getByRole("combobox"));
      const option = await screen.findByRole("option", { name: "Plain" });

      expect(
        option.querySelector('[aria-hidden="true"]')?.className ?? "",
      ).not.toContain("swatch");
    });
  });
});
