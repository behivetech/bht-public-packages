import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toast, dismissToast, showToast } from "./toast.js";

describe("Toast", () => {
  it("renders an empty viewport before showToast is called", () => {
    render(<Toast />);
    expect(screen.getByRole("region").querySelectorAll("li").length).toBe(0);
  });

  it("renders a toast's title and description after showToast is called", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Saved", description: "Your changes were saved." });
    });

    await waitFor(() => {
      expect(screen.getByText("Saved")).toBeTruthy();
    });
    expect(screen.getByText("Your changes were saved.")).toBeTruthy();
  });

  it("marks the variant through a modifier, not a data attribute", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Saved", variant: "success" });
    });

    const toast = await screen.findByText("Saved");
    const root = toast.closest("li") as HTMLElement;
    expect(root.className).toContain("--success");
    expect(root).not.toHaveAttribute("data-variant");
  });

  it("adds --open to a visible toast", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Opened" });
    });

    const toast = await screen.findByText("Opened");
    const root = toast.closest("li") as HTMLElement;
    expect(root.className).toContain("--open");
    expect(root.className).not.toContain("--closed");
  });

  it("uses the --error modifier for the error variant", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Failed", variant: "error" });
    });

    const toast = await screen.findByText("Failed");
    expect((toast.closest("li") as HTMLElement).className).toContain("--error");
  });

  it("uses the --warning modifier for the warning variant", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Expires soon", variant: "warning" });
    });

    const toast = await screen.findByText("Expires soon");
    expect((toast.closest("li") as HTMLElement).className).toContain(
      "--warning",
    );
  });

  it("renders no action button when no action is supplied", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "Saved" });
    });

    await waitFor(() => {
      expect(screen.getByText("Saved")).toBeTruthy();
    });
    expect(screen.getAllByRole("button").length).toBe(1);
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeTruthy();
  });

  it("renders the action button and fires onClick when clicked", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Toast />);
    act(() => {
      showToast({
        title: "Structure moved",
        action: { label: "Undo", onClick },
      });
    });

    const action = await screen.findByRole("button", { name: "Undo" });
    await user.click(action);

    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByText("Structure moved")).toBeNull();
    });
  });

  it("falls back to the label for the Radix altText", async () => {
    render(<Toast />);
    act(() => {
      showToast({
        title: "Moved",
        action: { label: "Undo", onClick: vi.fn() },
      });
    });

    const action = await screen.findByRole("button", { name: "Undo" });
    expect(action).toHaveAttribute("data-radix-toast-announce-alt", "Undo");
  });

  it("supports multiple simultaneous toasts", async () => {
    render(<Toast />);
    act(() => {
      showToast({ title: "First" });
      showToast({ title: "Second" });
    });

    await waitFor(() => {
      expect(screen.getByText("First")).toBeTruthy();
      expect(screen.getByText("Second")).toBeTruthy();
    });
  });

  it("removes a toast early when dismissToast is given the id showToast returned", async () => {
    render(<Toast />);

    let id = "";

    act(() => {
      id = showToast({ title: "Order not saved" });
    });
    expect(await screen.findByText("Order not saved")).toBeTruthy();

    act(() => dismissToast(id));

    await waitFor(() =>
      expect(screen.queryByText("Order not saved")).toBeNull(),
    );
  });

  it("names the dismiss control from dismissLabel", async () => {
    render(<Toast dismissLabel="Descartar" />);
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(
      await screen.findByRole("button", { name: "Descartar" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });
});
