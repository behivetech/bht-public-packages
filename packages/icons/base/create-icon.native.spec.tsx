import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import Svg from "react-native-svg";
import { createIcon } from "./create-icon.native";

const CheckIcon = createIcon(
  "CheckIcon",
  <>
    <path d="M20 6 9 17l-5-5" />
    <circle cx="12" cy="12" r="2" />
  </>,
);

describe("createIcon (native)", () => {
  it("is decorative and hidden from assistive technology without a name", () => {
    render(<CheckIcon testID="icon" />);
    const icon = screen.getByTestId("icon", { includeHiddenElements: true });

    expect(icon.props.accessibilityElementsHidden).toBe(true);
    expect(icon.props.importantForAccessibility).toBe("no-hide-descendants");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("is an image named by titleAccess", () => {
    render(<CheckIcon titleAccess="Done" />);
    expect(screen.getByRole("img", { name: "Done" })).toBeTruthy();
  });

  it("is an image named by aria-label", () => {
    render(<CheckIcon aria-label="Saved" />);
    expect(screen.getByRole("img", { name: "Saved" })).toBeTruthy();
  });

  it("sizes the svg from its variants, md by default", () => {
    render(
      <>
        <CheckIcon testID="md" />
        <CheckIcon testID="xl" size="xl" />
      </>,
    );
    const style = (id: string) =>
      StyleSheet.flatten(
        screen.getByTestId(id, { includeHiddenElements: true }).props.style,
      );

    expect(style("md")).toMatchObject({ width: 20, height: 20 });
    expect(style("xl")).toMatchObject({ width: 40, height: 40 });
  });

  it("keeps a size passed in a style array, and hands the svg a flat style", () => {
    render(<CheckIcon testID="icon" style={[{ width: 32, height: 32 }]} />);
    // the style the Svg component itself is given (its host element may compose its own array): flat, not the block's array
    const given = screen.UNSAFE_getByType(Svg).props.style;

    expect(Array.isArray(given)).toBe(false);
    expect(given).toMatchObject({ width: 32, height: 32 });
  });

  it("treats an empty titleAccess as no name, like the web", () => {
    render(<CheckIcon testID="icon" titleAccess="" aria-label="Saved" />);
    expect(screen.getByRole("img", { name: "Saved" })).toBeTruthy();
  });

  it("passes aria-labelledby on as accessibilityLabelledBy and keeps the image role", () => {
    render(<CheckIcon testID="icon" aria-labelledby="caption" />);
    const icon = screen.getByTestId("icon", { includeHiddenElements: true });

    expect(icon.props.accessibilityLabelledBy).toBe("caption");
    expect(icon.props.role).toBe("img");
  });

  it("draws gradients, defs and clip paths too", () => {
    const Painted = createIcon(
      "PaintedIcon",
      <>
        <defs>
          <linearGradient id="g">
            <stop offset="0" stopColor="red" />
          </linearGradient>
          <clipPath id="c">
            <rect width="4" height="4" />
          </clipPath>
        </defs>
        <use href="#c" />
      </>,
    );

    render(<Painted testID="icon" />);
    const types = screen
      .getByTestId("icon", { includeHiddenElements: true })
      .findAll(() => true, { deep: true })
      .map((node) => String(node.type));

    // a Stop draws nothing itself (its gradient reads it), so it is not a host node; some of these are host components named by a string, others classes whose source names them
    ["RNSVGDefs", "RNSVGLinearGradient", "RNSVGClipPath", "RNSVGUse"].forEach(
      (name) =>
        expect([name, types.some((type) => type.includes(name))]).toEqual([
          name,
          true,
        ]),
    );
  });

  it("draws the glyph's shapes with react-native-svg", () => {
    render(<CheckIcon testID="icon" />);
    const types = screen
      .getByTestId("icon", { includeHiddenElements: true })
      .findAll(() => true, { deep: true })
      .map((node) => String(node.type));

    expect(types).toContain("RNSVGPath");
    expect(types).toContain("RNSVGCircle");
  });

  it("takes the on-surface color unless a color is passed", () => {
    render(
      <>
        <CheckIcon testID="default" />
        <CheckIcon testID="blue" color="#0000ff" />
      </>,
    );
    const color = (id: string) =>
      screen.getByTestId(id, { includeHiddenElements: true }).props.color;

    expect(color("default")).toMatch(/^#/);
    expect(color("blue")).toBe("#0000ff");
  });

  it("draws its shapes in the color it is given: no element inside holds another for their currentColor", () => {
    render(<CheckIcon testID="icon" color="#0000ff" />);
    const colors = screen
      .getByTestId("icon", { includeHiddenElements: true })
      .findAll(
        (node) => typeof node.type === "string" && node.props.color != null,
      )
      .map((node) => node.props.color);

    expect(colors.length).toBeGreaterThan(0);
    expect(new Set(colors)).toEqual(new Set(["#0000ff"]));
  });
});
