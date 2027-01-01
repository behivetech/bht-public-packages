import { render, screen } from "@testing-library/react-native";
import { useReducedMotion } from "@behivetech/blocks.core/native";
import { Animated, StyleSheet } from "react-native";
import { Skeleton } from "./skeleton.native";

// The hook itself is tested in blocks.core; here the answer is the test's to give.
jest.mock("@behivetech/blocks.core/native", () => ({
  ...jest.requireActual("@behivetech/blocks.core/native"),
  useReducedMotion: jest.fn(() => true),
}));

const reducedMotion = useReducedMotion as jest.Mock;

describe("Skeleton (native)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("is hidden from assistive technology", () => {
    render(<Skeleton testID="s" />);
    const root = screen.getByTestId("s", { hidden: true });

    expect(root.props.accessibilityElementsHidden).toBe(true);
    expect(root.props.importantForAccessibility).toBe("no-hide-descendants");
  });

  it("draws one line by default, as many as asked, and none for a block", () => {
    const { rerender } = render(<Skeleton testID="s" />);
    const lines = () => screen.getByTestId("s", { hidden: true }).children;

    expect(lines()).toHaveLength(1);
    rerender(<Skeleton testID="s" lines={3} />);
    expect(lines()).toHaveLength(3);
    rerender(<Skeleton testID="s" variant="rect" lines={3} />);
    expect(lines()).toHaveLength(0);
  });

  it("makes only the last of several lines shorter", () => {
    render(<Skeleton testID="s" lines={3} />);
    const widths = screen
      .getByTestId("s", { hidden: true })
      .children.map(
        (line) =>
          typeof line !== "string" &&
          StyleSheet.flatten(line.props.style).width,
      );

    expect(widths).toEqual([undefined, undefined, "60%"]);
  });

  it("sizes a circle", () => {
    render(<Skeleton testID="s" variant="circle" />);
    const style = StyleSheet.flatten(
      screen.getByTestId("s", { hidden: true }).props.style,
    );

    expect(style.width).toBe(40);
    expect(style.height).toBe(40);
  });

  describe("the pulse", () => {
    const loops: { start: jest.Mock; stop: jest.Mock }[] = [];

    beforeEach(() => {
      loops.length = 0;
      jest.spyOn(Animated, "loop").mockImplementation(() => {
        const loop = { start: jest.fn(), stop: jest.fn(), reset: jest.fn() };

        loops.push(loop);
        return loop as unknown as Animated.CompositeAnimation;
      });
    });

    it("loops the opacity while motion is allowed, and stops on unmount", () => {
      reducedMotion.mockReturnValue(false);
      const { unmount } = render(<Skeleton testID="s" variant="rect" />);

      expect(loops).toHaveLength(1);
      expect(loops[0].start).toHaveBeenCalledTimes(1);
      expect(loops[0].stop).not.toHaveBeenCalled();
      unmount();
      expect(loops[0].stop).toHaveBeenCalledTimes(1);
    });

    it("stops the pulse and holds full opacity under reduced motion", () => {
      reducedMotion.mockReturnValue(true);
      render(<Skeleton testID="s" variant="rect" />);

      expect(loops).toHaveLength(0);
      expect(
        StyleSheet.flatten(
          screen.getByTestId("s", { hidden: true }).props.style,
        ).opacity,
      ).toBe(1);
    });
  });
});
