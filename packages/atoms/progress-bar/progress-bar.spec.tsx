import { render, screen } from "@testing-library/react";
import { ProgressBar } from "./progress-bar.js";

describe("ProgressBar", () => {
  it("is a progress bar with a name, a value and its text", () => {
    render(
      <ProgressBar
        label="Stories done"
        value={58}
        valueText="7 of 12 Stories done"
      />,
    );
    const bar = screen.getByRole("progressbar", { name: "Stories done" });

    expect(bar.getAttribute("aria-valuenow")).toBe("58");
    expect(bar.getAttribute("aria-valuetext")).toBe("7 of 12 Stories done");
  });

  it("says the percentage when it has no value text", () => {
    render(<ProgressBar label="Done" value={40} />);

    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe(
      "40%",
    );
  });

  it("shows the percentage and the caption as text, not by color alone", () => {
    render(<ProgressBar label="Done" value={58} caption="7 of 12" />);

    expect(screen.getByText("58%")).toBeTruthy();
    expect(screen.getByText("7 of 12")).toBeTruthy();
  });

  it("hides the percentage with showValue off and keeps the caption", () => {
    render(
      <ProgressBar
        label="Done"
        value={0}
        showValue={false}
        caption="No Stories"
      />,
    );

    expect(screen.queryByText("0%")).toBeNull();
    expect(screen.getByText("No Stories")).toBeTruthy();
  });

  it("draws no fill for 0 and a fill for a very small value", () => {
    const { container, rerender } = render(
      <ProgressBar label="Done" value={0} />,
    );

    expect(container.querySelector(".BHT__ProgressBarFill")).toBeNull();
    rerender(<ProgressBar label="Done" value={1} />);
    expect(container.querySelector(".BHT__ProgressBarFill")).not.toBeNull();
  });

  it("holds a value outside 0 to 100 to it", () => {
    render(<ProgressBar label="Done" value={250} />);

    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "100",
    );
  });

  it("rounds a fraction down, so 100 shows only at 100", () => {
    render(<ProgressBar label="Done" value={99.6} />);

    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "99",
    );
    expect(screen.getByText("99%")).toBeInTheDocument();
  });

  it("applies an additional className", () => {
    render(<ProgressBar label="Done" value={10} className="custom" />);

    expect(screen.getByRole("progressbar").className).toContain("custom");
  });
});
