import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tooltip } from "./tooltip.js";

describe("Tooltip", () => {
  it("renders the trigger and no tooltip until asked", () => {
    render(
      <Tooltip label="Rectangle">
        <button type="button">Rect</button>
      </Tooltip>,
    );
    expect(screen.getByRole("button", { name: "Rect" })).toBeTruthy();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("opens on hover", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip label="Rectangle">
        <button type="button">Rect</button>
      </Tooltip>,
    );

    await user.hover(screen.getByRole("button", { name: "Rect" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Rectangle");
  });

  it("puts className on the tooltip content, beside the block's own class", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip label="Rectangle" className="Mine">
        <button type="button">Rect</button>
      </Tooltip>,
    );

    await user.hover(screen.getByRole("button", { name: "Rect" }));
    const content = (await screen.findAllByText("Rectangle")).find((node) =>
      node.classList.contains("BHT__Tooltip__content"),
    );

    expect(content?.classList).toContain("Mine");
  });

  it("opens on keyboard focus", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip label="Rectangle">
        <button type="button">Rect</button>
      </Tooltip>,
    );

    await user.tab();
    expect(screen.getByRole("button", { name: "Rect" })).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Rectangle");
  });

  it("dismisses on Escape", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip label="Rectangle">
        <button type="button">Rect</button>
      </Tooltip>,
    );

    await user.tab();
    await screen.findByRole("tooltip");

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("tooltip")).toBeNull();
    });
  });

  it("places the tooltip on the requested side", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip label="Rectangle" side="right">
        <button type="button">Rect</button>
      </Tooltip>,
    );

    await user.tab();
    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip.closest("[data-side]")).toHaveAttribute(
      "data-side",
      "right",
    );
  });

  describe("disabled trigger", () => {
    it("keeps the trigger disabled and still focusable by keyboard", async () => {
      const user = userEvent.setup();
      render(
        <Tooltip label="No permission">
          <button type="button" disabled>
            Road
          </button>
        </Tooltip>,
      );

      const button = screen.getByRole("button", { name: "Road", hidden: true });
      expect(button).toBeDisabled();

      await user.tab();
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "No permission",
      );
    });

    it("opens on hover over the disabled control", async () => {
      const user = userEvent.setup();
      render(
        <Tooltip label="No permission">
          <button type="button" disabled>
            Road
          </button>
        </Tooltip>,
      );

      const wrapper = screen.getByRole("button", {
        name: "Road",
        hidden: true,
      }).parentElement as HTMLElement;

      await user.hover(wrapper);
      expect(await screen.findByRole("tooltip")).toHaveTextContent(
        "No permission",
      );
    });

    it("describes the wrapper so the reason is announced", async () => {
      const user = userEvent.setup();
      render(
        <Tooltip label="No permission">
          <button type="button" disabled>
            Road
          </button>
        </Tooltip>,
      );

      await user.tab();
      await screen.findByRole("tooltip");

      const wrapper = screen.getByRole("button", {
        name: "Road",
        hidden: true,
      }).parentElement as HTMLElement;
      expect(wrapper).toHaveAttribute("aria-describedby");
    });

    it("does not wrap an enabled trigger", () => {
      render(
        <Tooltip label="Rectangle">
          <button type="button">Rect</button>
        </Tooltip>,
      );

      const button = screen.getByRole("button", { name: "Rect" });
      expect(button).toHaveAttribute("data-state");
      expect(button.parentElement?.tagName).not.toBe("SPAN");
    });
  });
});
