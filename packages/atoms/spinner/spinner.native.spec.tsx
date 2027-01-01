import { render, screen } from "@testing-library/react-native";
import { ActivityIndicator, StyleSheet, type ViewStyle } from "react-native";
import { Spinner } from "./spinner.native";

describe("Spinner (native)", () => {
  it("announces a busy progress indicator with a label", () => {
    render(<Spinner />);
    const spinner = screen.getByRole("progressbar", { name: "Loading..." });

    expect(spinner.props.accessibilityState).toMatchObject({ busy: true });
  });

  it("takes a custom label", () => {
    render(<Spinner label="Saving" />);
    expect(screen.getByRole("progressbar", { name: "Saving" })).toBeTruthy();
  });

  it("draws the platform indicator in the ring color at the ring's size: sm and md scale the small one", () => {
    render(
      <>
        <Spinner size="sm" />
        <Spinner size="md" />
        <Spinner size="lg" />
      </>,
    );
    const [sm, md, lg] = screen.UNSAFE_getAllByType(ActivityIndicator);
    const box = (indicator?: { props: { style?: unknown } }) => {
      const { width, height, transform } =
        StyleSheet.flatten(indicator?.props.style as ViewStyle) ?? {};

      return { width, height, transform };
    };

    // the platform draws "small" at 20 dp: scaled to fill a 16 dp box for sm and a 24 dp one for md
    expect([sm?.props.size, md?.props.size, lg?.props.size]).toEqual([
      "small",
      "small",
      "large",
    ]);
    expect(box(sm)).toEqual({
      width: 16,
      height: 16,
      transform: [{ scale: 0.8 }],
    });
    expect(box(md)).toEqual({
      width: 24,
      height: 24,
      transform: [{ scale: 1.2 }],
    });
    expect(box(lg).transform).toBeUndefined();
    expect(sm?.props.color).toBeTruthy();
  });

  it("is as wide as its content in a column, as the inline element is on the web", () => {
    render(<Spinner />);
    expect(
      StyleSheet.flatten(screen.getByRole("progressbar").props.style).alignSelf,
    ).toBe("flex-start");
  });
});
