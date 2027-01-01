import { fireEvent, render, screen } from "@testing-library/react-native";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import { Button } from "./button.native";

/** An icon stand-in: an element that takes a `color` prop, as an icon made with `createIcon` does. */
const Probe = ({ color }: { color?: string }) => (
  <Text testID="probe">{color ?? "none"}</Text>
);

/** The style of the pressed layer: the view the button draws under its label, over its whole box. */
const pressedLayer = () =>
  StyleSheet.flatten(
    screen
      .getByRole("button")
      .findAll(
        (node) =>
          typeof node.type === "string" &&
          StyleSheet.flatten(node.props.style)?.position === "absolute",
      )[0]?.props.style,
  );

describe("Button (native)", () => {
  it("is a button that announces its label", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  });

  it("renders a number and an interpolated label as text", () => {
    const count = 3;

    render(
      <>
        <Button>{7}</Button>
        <Button>Delete {count}</Button>
      </>,
    );
    expect(screen.getByText("7").type).toBe("Text");
    expect(screen.getByText("Delete 3").type).toBe("Text");
  });

  it("calls onPress", () => {
    const onPress = jest.fn();

    render(<Button onPress={onPress}>Save</Button>);
    fireEvent.press(screen.getByRole("button"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("announces disabled and does not press", () => {
    const onPress = jest.fn();

    render(
      <Button disabled onPress={onPress}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button");

    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("announces busy, shows a spinner and blocks presses while loading", () => {
    const onPress = jest.fn();

    render(
      <Button loading onPress={onPress}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button");

    expect(button.props.accessibilityState).toMatchObject({ busy: true });
    expect(screen.UNSAFE_queryByType(ActivityIndicator)).toBeTruthy();
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("covers the whole rounded button with a layer in the label's color while it is pressed", () => {
    render(<Button variant="ghost">Save</Button>);
    const button = screen.getByRole("button");
    const { color, overflow } = StyleSheet.flatten(button.props.style);

    // the layer fills the button, which clips it to its own rounded shape
    expect(overflow).toBe("hidden");
    expect(pressedLayer()).toMatchObject({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: color,
      opacity: 0,
    });
    fireEvent(button, "pressIn");
    expect(pressedLayer().opacity).toBeGreaterThan(0);
    fireEvent(button, "pressOut");
    expect(pressedLayer().opacity).toBe(0);
  });

  // The web's icon takes the label's `currentColor`; a native icon inherits nothing and was drawn in the default
  // text color, which is hard to read on a filled button.
  it("gives an icon-only button's icon the label's color, unless the icon sets its own", () => {
    const { rerender } = render(
      <Button iconOnly accessibilityLabel="Help">
        <Probe />
      </Button>,
    );
    const { color } = StyleSheet.flatten(
      screen.getByRole("button").props.style,
    );

    expect(typeof color).toBe("string");
    expect(screen.getByTestId("probe").props.children).toBe(color);

    rerender(
      <Button iconOnly accessibilityLabel="Help">
        <Probe color="#123456" />
      </Button>,
    );
    expect(screen.getByTestId("probe").props.children).toBe("#123456");
  });

  it("takes a width floor and a start-aligned label only when asked", () => {
    const { rerender } = render(<Button>Save</Button>);
    const plain = StyleSheet.flatten(screen.getByRole("button").props.style);

    expect(plain.justifyContent).toBe("center");

    rerender(
      <Button width="wide" align="start">
        Save
      </Button>,
    );
    const asked = StyleSheet.flatten(screen.getByRole("button").props.style);

    expect(asked.justifyContent).toBe("flex-start");
    expect(asked.minWidth).toBeGreaterThan(plain.minWidth as number);
  });

  it("is as wide as its content in a column, as the inline element is on the web", () => {
    render(<Button>Save</Button>);
    expect(
      StyleSheet.flatten(screen.getByRole("button").props.style).alignSelf,
    ).toBe("flex-start");
  });

  it("styles each variant and size, then the style it is given", () => {
    render(
      <Button variant="danger" size="lg" style={{ opacity: 0.5 }}>
        Delete
      </Button>,
    );
    const style = StyleSheet.flatten(screen.getByRole("button").props.style);

    expect(style).toMatchObject({ minHeight: 48, opacity: 0.5 });
    expect(style.backgroundColor).toBeTruthy();
  });

  describe("the press target", () => {
    const MIN_TARGET = 44;

    it.each([
      ["sm", 32],
      ["md", 40],
      ["lg", 48],
    ] as const)(
      "reaches 44 dp at size %s: the size's own floor and the block's hit slop",
      (size, floor) => {
        render(<Button size={size}>Save</Button>);
        const button = screen.getByRole("button");
        const style = StyleSheet.flatten(button.props.style);

        expect(style).toMatchObject({ minHeight: floor, minWidth: floor });
        expect(button.props.hitSlop).toBe(6);
        expect(floor + 2 * button.props.hitSlop).toBeGreaterThanOrEqual(
          MIN_TARGET,
        );
      },
    );
  });

  it("passes the consumer's handlers and hit area on, after the block's own", () => {
    const onPressIn = jest.fn();

    render(
      <Button onPressIn={onPressIn} hitSlop={16}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button");

    fireEvent(button, "pressIn");
    expect(onPressIn).toHaveBeenCalledTimes(1);
    // the block's own handler ran too: the pressed layer shows
    expect(pressedLayer().opacity).toBeGreaterThan(0);
    expect(button.props.hitSlop).toBe(16);
  });
});
