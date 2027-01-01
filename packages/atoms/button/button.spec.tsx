import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./button.js";

describe("Button", () => {
  it("renders children", () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText("Click me")).toBeTruthy();
  });

  it("carries a width and an align class only when asked", () => {
    const { rerender } = render(<Button>Plain</Button>);
    const plain = screen.getByRole("button").classList;

    expect(plain).not.toContain("BHT__Button--wide");
    expect(plain).not.toContain("BHT__Button--align-start");

    rerender(
      <Button width="wide" align="start">
        Plain
      </Button>,
    );
    const asked = screen.getByRole("button").classList;

    expect(asked).toContain("BHT__Button--wide");
    expect(asked).toContain("BHT__Button--align-start");
  });

  it("is disabled when disabled prop is true", () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("is disabled when loading", () => {
    render(<Button loading>Loading</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click me</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not call onClick when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("applies the icon-only modifier class", () => {
    render(
      <Button iconOnly aria-label="Delete">
        ✕
      </Button>,
    );
    expect(screen.getByRole("button").className).toContain("icon-only");
  });

  it("renders its single child directly via asChild instead of a <button>", () => {
    render(
      <Button asChild>
        <a href="/somewhere">Go</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Go" });
    expect(link).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("Button ghost variant", () => {
  it("renders the ghost modifier that carries the --button-label-color hook", () => {
    render(<Button variant="ghost">Cancel</Button>);
    expect(screen.getByRole("button").className).toContain(
      "BHT__Button--ghost",
    );
  });
});
