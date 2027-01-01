import { render, screen } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";
import { ProgressBar } from "./progress-bar.native";

describe("ProgressBar (native)", () => {
  it("is a progress bar with a name, a value and its text", () => {
    render(
      <ProgressBar
        label="Stories done"
        value={58}
        valueText="7 of 12 Stories done"
      />,
    );
    const bar = screen.getByRole("progressbar", { name: "Stories done" });

    expect(bar.props.accessibilityValue).toMatchObject({
      now: 58,
      text: "7 of 12 Stories done",
    });
  });

  it("shows the percentage and the caption as text", () => {
    render(<ProgressBar label="Done" value={58} caption="7 of 12" />);

    expect(screen.getByText("58%")).toBeTruthy();
    expect(screen.getByText("7 of 12")).toBeTruthy();
  });

  it("sizes the fill as a share of the track, and draws none for 0", () => {
    const widths = () =>
      screen
        .UNSAFE_getAllByType(View)
        .map((node) => StyleSheet.flatten(node.props.style)?.width)
        .filter((width) => typeof width === "string");
    const { rerender } = render(<ProgressBar label="Done" value={58} />);

    expect(widths()).toEqual(["58%"]);
    rerender(<ProgressBar label="Done" value={0} />);
    expect(widths()).toEqual([]);
  });
});
