import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { Checkbox } from "./checkbox.native";

describe("Checkbox (native)", () => {
  it("is an unchecked checkbox by default", () => {
    render(<Checkbox />);
    expect(
      screen.getByRole("checkbox").props.accessibilityState,
    ).not.toMatchObject({
      checked: true,
    });
  });

  it("checks when pressed and tells onCheckedChange", () => {
    const onCheckedChange = jest.fn();

    render(<Checkbox onCheckedChange={onCheckedChange} />);
    fireEvent.press(screen.getByRole("checkbox"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("checkbox").props.accessibilityState).toMatchObject(
      {
        checked: true,
      },
    );
  });

  it("follows `checked` when controlled", () => {
    render(<Checkbox checked />);
    fireEvent.press(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox").props.accessibilityState).toMatchObject(
      {
        checked: true,
      },
    );
  });

  it("announces the mixed state when indeterminate", () => {
    render(<Checkbox checked="indeterminate" />);
    expect(screen.getByRole("checkbox").props.accessibilityState).toMatchObject(
      {
        checked: "mixed",
      },
    );
  });

  it("hides the glyph from accessibility so it does not become the name", () => {
    render(<Checkbox checked />);
    const glyph = screen.getByText("\u2713", { includeHiddenElements: true });

    expect(glyph.props.accessibilityElementsHidden).toBe(true);
  });

  it("dims a disabled checkbox and announces it as disabled", () => {
    render(
      <>
        <Checkbox testID="on" />
        <Checkbox testID="off" disabled />
      </>,
    );
    const opacity = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style).opacity;

    expect(opacity("on")).toBeUndefined();
    expect(opacity("off")).toBe(0.5);
    expect(screen.getByTestId("off").props.accessibilityState).toMatchObject({
      disabled: true,
    });
  });

  it("fills a checked invalid checkbox with the error color, as the web does", () => {
    render(
      <>
        <Checkbox testID="ok" checked />
        <Checkbox testID="bad" checked invalid />
        <Checkbox testID="empty" invalid />
      </>,
    );
    const fill = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;

    expect(fill("bad")).not.toBe(fill("ok"));
    expect(fill("empty")).not.toBe(fill("bad"));
  });

  it("passes the consumer's handlers and hit area on, after the block's own", () => {
    const onPressIn = jest.fn();

    render(<Checkbox onPressIn={onPressIn} hitSlop={20} />);
    const box = screen.getByRole("checkbox");

    fireEvent(box, "pressIn");
    expect(onPressIn).toHaveBeenCalledTimes(1);
    // the block's own handler ran too: the box dims while it is pressed
    expect(
      StyleSheet.flatten(screen.getByRole("checkbox").props.style).opacity,
    ).toBe(0.7);
    expect(box.props.hitSlop).toBe(20);
  });

  describe("the press target", () => {
    const MIN_TARGET = 44;

    it("is a 20 dp box in a 44 dp target that takes no room in the layout", () => {
      render(<Checkbox />);
      const box = screen.getByRole("checkbox");
      const style = StyleSheet.flatten(box.props.style);

      expect(style).toMatchObject({ width: 20, height: 20 });
      expect(box.props.hitSlop).toBe(12);
      // what a finger reaches: the box and its hit slop on both sides
      expect(style.width + 2 * box.props.hitSlop).toBeGreaterThanOrEqual(
        MIN_TARGET,
      );
      expect(style.height + 2 * box.props.hitSlop).toBeGreaterThanOrEqual(
        MIN_TARGET,
      );
      // and the layout is the box's alone: an app's rows and alignment do not move
      expect(style.margin).toBeUndefined();
      expect(style.marginTop).toBeUndefined();
      expect(style.marginLeft).toBeUndefined();
    });

    it("draws a glyph that fits the box", () => {
      render(<Checkbox checked />);
      const glyph = screen.getByText("\u2713", { includeHiddenElements: true });

      expect(StyleSheet.flatten(glyph.props.style)).toMatchObject({
        fontSize: 12,
        lineHeight: 12,
      });
    });
  });

  describe("an invalid checkbox", () => {
    it("says so to a screen reader, in its hint", () => {
      render(
        <>
          <Checkbox testID="ok" />
          <Checkbox testID="bad" invalid />
        </>,
      );
      expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
        "Invalid entry",
      );
      expect(screen.getByTestId("ok").props.accessibilityHint).toBeUndefined();
    });

    it("says the label it is given, before the caller's own hint", () => {
      render(
        <>
          <Checkbox
            testID="bad"
            invalid
            invalidLabel="No válido"
            accessibilityHint="Required to continue"
          />
          <Checkbox testID="ok" accessibilityHint="Required to continue" />
        </>,
      );
      expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
        "No válido, Required to continue",
      );
      expect(screen.getByTestId("ok").props.accessibilityHint).toBe(
        "Required to continue",
      );
    });
  });
});
