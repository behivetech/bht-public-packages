import { OverlayHost, OverlayWindow } from "@behivetech/blocks.core/native";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { AccessibilityInfo, StyleSheet, Text, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { showToast, Toast } from "./toast.native";

/** An app with its overlay host, a screen that holds the one `Toast`, and a dialog that may be open. */
const App = ({ open, duration }: { open: boolean; duration?: number }) => (
  <OverlayHost>
    <View testID="screen">
      <Text>Screen</Text>
      <Toast duration={duration} />
    </View>
    <OverlayWindow visible={open} transparent>
      <View testID="dialog" accessibilityViewIsModal>
        <Text>Dialog</Text>
        <OverlayHost />
      </View>
    </OverlayWindow>
  </OverlayHost>
);

/** Whether the toast is drawn inside the dialog: in its window, where a screen reader that stays in the dialog reaches it. */
const isInDialog = (text: string) =>
  screen.queryByTestId("dialog") !== null &&
  within(screen.getByTestId("dialog")).queryByText(text) !== null;

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  // React Native's own setup mocks `AccessibilityInfo` with plain mock functions, which a restore does not clear
  jest.clearAllMocks();
});

describe("Toast (native): the overlay layer", () => {
  it("is drawn above the screen, outside the view that holds `Toast`", () => {
    render(<App open={false} />);
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(
      within(screen.getByTestId("screen")).queryByText("Saved"),
    ).toBeNull();
  });

  it("is drawn above a dialog that is open when it is shown: inside the dialog, after its content", () => {
    render(<App open />);
    act(() => {
      showToast({ title: "Saved" });
    });
    const drawn = screen
      .getByTestId("dialog")
      .children.map((child) =>
        typeof child === "string"
          ? []
          : ["Dialog", "Saved"].filter((text) =>
              within(child).queryByText(text),
            ),
      )
      .filter((texts) => texts.length > 0);

    expect(drawn).toEqual([["Dialog"], ["Saved"]]);
    expect(screen.getAllByText("Saved")).toHaveLength(1);
  });

  it("moves with a dialog that opens and closes while it is up, keeps its time, and tells iOS once", () => {
    const announce = jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => undefined);
    const { rerender } = render(<App open={false} duration={1000} />);

    act(() => {
      showToast({ title: "Saved" });
    });
    act(() => {
      jest.advanceTimersByTime(400);
    });
    rerender(<App open duration={1000} />);
    expect(isInDialog("Saved")).toBe(true);
    act(() => {
      jest.advanceTimersByTime(400);
    });
    rerender(<App open={false} duration={1000} />);
    expect(screen.getAllByText("Saved")).toHaveLength(1);
    act(() => {
      jest.advanceTimersByTime(199);
    });
    expect(screen.getByText("Saved")).toBeTruthy();
    // 1000 ms after it was shown, whichever window it was drawn in
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.queryByText("Saved")).toBeNull();
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it("still closes from its controls while it is drawn in a dialog", () => {
    const onClick = jest.fn();

    render(<App open />);
    act(() => {
      showToast({ title: "Deleted", action: { label: "Undo", onClick } });
      showToast({ title: "Saved" });
    });
    expect(isInDialog("Deleted")).toBe(true);
    fireEvent.press(screen.getByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Deleted")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Saved")).toBeNull();
  });
});

describe("Toast (native): safe area", () => {
  /** The style of the view the toasts' viewport sits in: the first view above a toast that is placed from the top. */
  const frame = () => {
    let element = screen.getByText("Saved").parent;
    let style: Record<string, unknown> = {};

    while (element && style.top === undefined) {
      style =
        typeof element.type === "string"
          ? (StyleSheet.flatten(element.props.style) ?? {})
          : {};
      element = element.parent;
    }

    return style;
  };

  it("sits above the home indicator, inside the insets of the app's SafeAreaProvider", () => {
    render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 47, right: 0, bottom: 34, left: 0 }}
      >
        <OverlayHost>
          <Toast />
        </OverlayHost>
      </SafeAreaInsetsContext.Provider>,
    );
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(frame()).toEqual({
      position: "absolute",
      top: 47,
      right: 0,
      bottom: 34,
      left: 0,
    });
  });

  it("sits inside the insets where it is drawn over the view that holds it, in an app with no OverlayHost", () => {
    render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 47, right: 0, bottom: 34, left: 0 }}
      >
        <View testID="screen">
          <Toast />
        </View>
      </SafeAreaInsetsContext.Provider>,
    );
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(
      within(screen.getByTestId("screen")).getByText("Saved"),
    ).toBeTruthy();
    expect(frame()).toMatchObject({ top: 47, bottom: 34 });
  });

  it("fills the layer as before outside a SafeAreaProvider", () => {
    render(
      <OverlayHost>
        <Toast />
      </OverlayHost>,
    );
    act(() => {
      showToast({ title: "Saved" });
    });
    expect(frame()).toEqual({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });

  it("passes touches through, outside the toasts themselves", () => {
    render(
      <OverlayHost>
        <Toast />
      </OverlayHost>,
    );
    act(() => {
      showToast({ title: "Saved" });
    });
    let element = screen.getByText("Saved").parent;
    const pointerEvents: unknown[] = [];

    while (element) {
      if (typeof element.type === "string" && element.props.pointerEvents) {
        pointerEvents.push(element.props.pointerEvents);
      }
      element = element.parent;
    }
    // the viewport, the frame it sits in, and the layer
    expect(pointerEvents).toEqual(["box-none", "box-none", "box-none"]);
  });
});
