import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Notice } from "./notice.js";

describe("Notice", () => {
  it("renders the message and the title", () => {
    render(<Notice title="Heads up">Something changed.</Notice>);
    expect(screen.getByText("Heads up")).toBeTruthy();
    expect(screen.getByText("Something changed.")).toBeTruthy();
  });

  it("announces the error tone as an alert", () => {
    render(<Notice tone="error">Failed</Notice>);
    expect(screen.getByRole("alert").textContent).toContain("Failed");
  });

  it("announces the other tones as a status", () => {
    render(<Notice>Saved</Notice>);
    expect(screen.getByRole("status").textContent).toContain("Saved");
  });

  it("lets the caller choose the role", () => {
    render(
      <Notice tone="error" role="status">
        Failed
      </Notice>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("renders no role for none", () => {
    render(<Notice role="none">Quiet</Notice>);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("hides the icon from assistive technology", () => {
    const { container } = render(<Notice icon={<svg />}>Text</Notice>);
    expect(container.querySelector("[aria-hidden='true']")).toBeTruthy();
  });

  it("renders no dismiss button without onDismiss", () => {
    render(<Notice>Text</Notice>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders no dismiss button without a dismissLabel, so none is unnamed", () => {
    render(<Notice onDismiss={() => {}}>Saved</Notice>);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("calls onDismiss from the labeled dismiss button", async () => {
    const onDismiss = vi.fn();
    render(
      <Notice onDismiss={onDismiss} dismissLabel="Dismiss">
        Text
      </Notice>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("applies the tone modifier and the additional className", () => {
    render(
      <Notice tone="warning" className="custom">
        Text
      </Notice>,
    );
    const root = screen.getByRole("status");
    expect(root.className).toContain("custom");
    expect(root.className).toContain("tone-warning");
  });
});
