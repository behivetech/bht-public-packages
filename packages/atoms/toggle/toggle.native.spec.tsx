import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { Toggle } from "./toggle.native";

describe("Toggle (native)", () => {
  it("is a switch that is off by default, and says so", () => {
    render(<Toggle accessibilityLabel="Alerts" />);
    expect(
      screen.getByRole("switch", { name: "Alerts" }).props.accessibilityState,
    ).toMatchObject({ checked: false });
  });

  it("turns on when pressed and tells onCheckedChange", () => {
    const onCheckedChange = jest.fn();

    render(
      <Toggle accessibilityLabel="Alerts" onCheckedChange={onCheckedChange} />,
    );
    fireEvent.press(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("switch").props.accessibilityState).toMatchObject({
      checked: true,
    });
    fireEvent.press(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
  });

  it("starts on with `defaultChecked`", () => {
    render(<Toggle defaultChecked />);
    expect(screen.getByRole("switch").props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  it("follows `checked` when controlled", () => {
    const onCheckedChange = jest.fn();

    render(<Toggle checked onCheckedChange={onCheckedChange} />);
    fireEvent.press(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("switch").props.accessibilityState).toMatchObject({
      checked: true,
    });
  });

  it("announces disabled and does not turn", () => {
    const onCheckedChange = jest.fn();

    render(<Toggle disabled onCheckedChange={onCheckedChange} />);
    const toggle = screen.getByRole("switch");

    expect(toggle.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(toggle);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("moves the thumb along the track and fills the track when it is on", () => {
    render(
      <>
        <Toggle testID="off" />
        <Toggle testID="on" defaultChecked />
      </>,
    );
    const track = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style);
    const thumbLeft = (id: string) => {
      const [thumb] = screen.getByTestId(id).children as unknown as Array<{
        props: { style: object };
      }>;

      return StyleSheet.flatten(thumb.props.style).left;
    };

    expect(track("on").backgroundColor).not.toBe(track("off").backgroundColor);
    expect(thumbLeft("on")).toBeGreaterThan(thumbLeft("off"));
  });

  it("gives an invalid toggle the error outline, as the web does", () => {
    render(
      <>
        <Toggle testID="ok" />
        <Toggle testID="bad" invalid />
      </>,
    );
    const outline = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style).outlineColor;

    expect(outline("bad")).not.toBe(outline("ok"));
  });

  describe("the press target", () => {
    const MIN_TARGET = 44;

    it("is a 44 by 24 dp track in a 44 by 44 dp target that takes no room in the layout", () => {
      render(<Toggle />);
      const track = screen.getByRole("switch");
      const style = StyleSheet.flatten(track.props.style);
      const slop = track.props.hitSlop as { top: number; bottom: number };

      expect(style).toMatchObject({ width: 44, height: 24 });
      expect(style.width).toBeGreaterThanOrEqual(MIN_TARGET);
      // what a finger reaches: the track and its hit slop above and below
      expect(style.height + slop.top + slop.bottom).toBeGreaterThanOrEqual(
        MIN_TARGET,
      );
      // and the layout is the track's alone: an app's rows and alignment do not move
      expect(style.marginTop).toBeUndefined();
      expect(style.marginBottom).toBeUndefined();
    });
  });

  it("passes the consumer's handlers and hit area on, after the block's own", () => {
    const onFocus = jest.fn();

    render(<Toggle onFocus={onFocus} hitSlop={24} />);
    const track = screen.getByRole("switch");

    fireEvent(track, "focus");
    expect(onFocus).toHaveBeenCalledTimes(1);
    // the block's own handler ran too: the focus ring is drawn
    expect(
      StyleSheet.flatten(screen.getByRole("switch").props.style).outlineWidth,
    ).toBe(3);
    expect(track.props.hitSlop).toBe(24);
  });

  describe("an invalid toggle", () => {
    it("says so to a screen reader, in its hint", () => {
      render(
        <>
          <Toggle testID="ok" />
          <Toggle testID="bad" invalid />
        </>,
      );
      expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
        "Invalid entry",
      );
      expect(screen.getByTestId("ok").props.accessibilityHint).toBeUndefined();
    });

    it("says the label it is given, before the caller's own hint", () => {
      render(
        <Toggle
          invalid
          invalidLabel="No válido"
          accessibilityHint="Turns alerts on"
        />,
      );
      expect(screen.getByRole("switch").props.accessibilityHint).toBe(
        "No válido, Turns alerts on",
      );
    });
  });
});
