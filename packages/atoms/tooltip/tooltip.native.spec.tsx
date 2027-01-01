import { OverlayHost, OverlayWindow } from "@behivetech/blocks.core/native";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { createRef, type ReactElement } from "react";
import {
  AccessibilityInfo,
  Dimensions,
  I18nManager,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Tooltip } from "./tooltip.native";

/** Where the trigger is in the window, as `measureInWindow` reports it: x, y, width, height. */
const TRIGGER = [100, 200, 40, 48] as const;
const WINDOW = { width: 390, height: 844, scale: 3, fontScale: 1 };
const TOUCH = { nativeEvent: { pageX: 50, pageY: 60 } };

/** Renders inside the overlay host an app mounts at its root, where a tooltip is drawn. */
const renderInApp = (ui: ReactElement) =>
  render(<OverlayHost>{ui}</OverlayHost>);

const saveButton = (props: object = {}) => (
  <Pressable role="button" accessibilityLabel="Save" {...props}>
    <Text>S</Text>
  </Pressable>
);

/** The style of the view the overlay layer places the tooltip in, as the device applies it. */
const placement = () => {
  let element = screen.getByRole("tooltip").parent;

  while (element && typeof element.type !== "string") {
    element = element.parent;
  }

  return StyleSheet.flatten(element?.props.style);
};

beforeEach(() => {
  jest.useFakeTimers();
  jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => undefined);
  jest.spyOn(Dimensions, "get").mockReturnValue(WINDOW);
  // a view answers with the trigger's place; the test renderer lays nothing out, so nothing else is measured
  jest
    .spyOn(View.prototype, "measureInWindow")
    .mockImplementation((callback: (...place: number[]) => void) =>
      callback(...TRIGGER),
    );
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  // React Native's own setup mocks `AccessibilityInfo` with plain mock functions, which a restore does not clear
  jest.clearAllMocks();
});

describe("Tooltip (native)", () => {
  it("is not shown until the trigger is long-pressed", () => {
    renderInApp(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    expect(screen.queryByText("Save the draft")).toBeNull();
    fireEvent(screen.getByRole("button", { name: "Save" }), "longPress", TOUCH);
    expect(screen.getByText("Save the draft")).toBeTruthy();
  });

  it("does not show on a plain press, and leaves the trigger's own press alone", () => {
    const onPress = jest.fn();

    renderInApp(
      <Tooltip label="Save the draft">{saveButton({ onPress })}</Tooltip>,
    );
    fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Save the draft")).toBeNull();
  });

  it("runs the trigger's own long press too, and leaves its other handlers alone", () => {
    const onLongPress = jest.fn();
    const onPressOut = jest.fn();

    renderInApp(
      <Tooltip label="Save the draft">
        {saveButton({ onLongPress, onPressOut })}
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "Save" });

    fireEvent(trigger, "longPress", TOUCH);
    fireEvent(trigger, "pressOut", TOUCH);
    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(onPressOut).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Save the draft")).toBeTruthy();
  });

  it("shows on a long press that is fired with no event, as a test does", () => {
    renderInApp(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    fireEvent(screen.getByRole("button", { name: "Save" }), "longPress");
    expect(screen.getByText("Save the draft")).toBeTruthy();
  });

  it("hides after a few seconds, and starts the time again on another long press", () => {
    renderInApp(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    const trigger = screen.getByRole("button", { name: "Save" });

    fireEvent(trigger, "longPress", TOUCH);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    fireEvent(trigger, "longPress", TOUCH);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByText("Save the draft")).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByText("Save the draft")).toBeNull();
  });

  it("tells a screen reader: the trigger's hint, an announcement and a live region", () => {
    renderInApp(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    const trigger = screen.getByRole("button", { name: "Save" });

    expect(trigger.props.accessibilityHint).toBe("Save the draft");
    fireEvent(trigger, "longPress", TOUCH);
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      "Save the draft",
    );
    expect(screen.getByRole("tooltip").props.accessibilityLiveRegion).toBe(
      "polite",
    );
  });

  it("announces on iOS only, where a live region does not speak", () => {
    renderInApp(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    jest.mocked(AccessibilityInfo.announceForAccessibility).mockClear();
    jest.replaceProperty(Platform, "OS", "android");
    fireEvent(screen.getByRole("button", { name: "Save" }), "longPress", TOUCH);
    expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
    expect(screen.getByRole("tooltip")).toBeTruthy();
  });

  it("keeps the trigger's own hint", () => {
    renderInApp(
      <Tooltip label="Save the draft">
        {saveButton({ accessibilityHint: "Stores the draft" })}
      </Tooltip>,
    );
    expect(
      screen.getByRole("button", { name: "Save" }).props.accessibilityHint,
    ).toBe("Stores the draft");
  });

  it("takes the long press for a disabled trigger, in a group", () => {
    renderInApp(
      <Tooltip label="Fill in the form first">
        <Pressable role="button" accessibilityLabel="Send" disabled>
          <Text>Send</Text>
        </Pressable>
      </Tooltip>,
    );
    const group = screen.UNSAFE_getAllByProps({ role: "group" })[0];

    expect(group).toBeTruthy();
    expect(group.props.accessibilityHint).toBe("Fill in the form first");
    fireEvent(group, "longPress", TOUCH);
    expect(screen.getByText("Fill in the form first")).toBeTruthy();
  });
});

describe("Tooltip (native): an element that takes no onLongPress", () => {
  const avatar = (props: object = {}) => (
    <View testID="avatar" accessibilityLabel="Ada Lovelace" {...props}>
      <Text>AL</Text>
    </View>
  );

  it("shows once a View has been held for as long as a long press", () => {
    renderInApp(<Tooltip label="Ada Lovelace">{avatar()}</Tooltip>);
    const view = screen.getByTestId("avatar");

    // a `View` fires no `onLongPress` on a device: the tooltip times the hold through the responder system
    expect(view.props.onStartShouldSetResponder(TOUCH)).toBe(true);
    act(() => view.props.onResponderGrant(TOUCH));
    act(() => {
      jest.advanceTimersByTime(499);
    });
    expect(screen.queryByRole("tooltip")).toBeNull();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(screen.getByRole("tooltip")).toBeTruthy();
  });

  it("does not show when the hold ends early, or when another view takes the touch", () => {
    renderInApp(<Tooltip label="Ada Lovelace">{avatar()}</Tooltip>);
    const view = screen.getByTestId("avatar");

    act(() => view.props.onResponderGrant(TOUCH));
    act(() => view.props.onResponderRelease(TOUCH));
    act(() => view.props.onResponderGrant(TOUCH));
    act(() => view.props.onResponderTerminate(TOUCH));
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("runs the element's own responder handlers, and leaves the touch alone when the element refuses it", () => {
    const handlers = {
      onStartShouldSetResponder: jest.fn(() => false),
      onResponderGrant: jest.fn(),
      onResponderRelease: jest.fn(),
      onResponderTerminate: jest.fn(),
    };

    renderInApp(<Tooltip label="Ada Lovelace">{avatar(handlers)}</Tooltip>);
    const view = screen.getByTestId("avatar");

    expect(view.props.onStartShouldSetResponder(TOUCH)).toBe(false);
    act(() => view.props.onResponderGrant(TOUCH));
    act(() => view.props.onResponderRelease(TOUCH));
    act(() => view.props.onResponderTerminate(TOUCH));
    expect(handlers.onResponderGrant).toHaveBeenCalledTimes(1);
    expect(handlers.onResponderRelease).toHaveBeenCalledTimes(1);
    expect(handlers.onResponderTerminate).toHaveBeenCalledTimes(1);
  });

  it("shows once for one hold on a Text, which reports it through onLongPress and through the responder handlers", () => {
    renderInApp(
      <Tooltip label="Opens the profile">
        <Text testID="name">Ada</Text>
      </Tooltip>,
    );
    const text = screen.getByTestId("name");

    // the hold the tooltip times ends as the text's own long press fires: two reports of one hold
    act(() => text.props.onResponderGrant(TOUCH));
    act(() => {
      jest.advanceTimersByTime(500);
    });
    act(() => text.props.onLongPress(TOUCH));
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("tooltip")).toHaveLength(1);
    // the next hold, as long again, shows it again
    act(() => text.props.onResponderRelease(TOUCH));
    act(() => text.props.onResponderGrant(TOUCH));
    act(() => {
      jest.advanceTimersByTime(500);
    });
    act(() => text.props.onLongPress(TOUCH));
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledTimes(2);
  });

  it("shows again on the next long press of an element that tells the tooltip nothing but its long presses", () => {
    // a control of the app's own that takes `onLongPress` and passes nothing else on
    const Chip = ({ onLongPress }: { onLongPress?: () => void }) => (
      <Text testID="chip" onLongPress={onLongPress}>
        Draft
      </Text>
    );

    renderInApp(
      <Tooltip label="Not sent yet">
        <Chip />
      </Tooltip>,
    );
    fireEvent(screen.getByTestId("chip"), "longPress", TOUCH);
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent(screen.getByTestId("chip"), "longPress", TOUCH);
    expect(screen.getByRole("tooltip")).toBeTruthy();
  });
});

describe("Tooltip (native): where it is drawn", () => {
  const show = () =>
    fireEvent(screen.getByRole("button", { name: "Save" }), "longPress", TOUCH);

  it("adds no view around an enabled trigger, so its layout is its own", () => {
    renderInApp(
      <View testID="row">
        <Tooltip label="Save the draft">{saveButton()}</Tooltip>
      </View>,
    );
    let parent = screen.getByRole("button", { name: "Save" }).parent;

    while (parent && typeof parent.type !== "string") {
      parent = parent.parent;
    }
    // the first view above the trigger is the row the app put it in
    expect(parent?.props.testID).toBe("row");
  });

  it("is drawn in the overlay layer, outside a container that would clip it or paint over it", () => {
    renderInApp(
      <View testID="card" style={{ overflow: "hidden" }}>
        <Tooltip label="Save the draft">{saveButton()}</Tooltip>
        <Text>A later sibling</Text>
      </View>,
    );
    show();
    expect(screen.getByRole("tooltip")).toBeTruthy();
    expect(
      within(screen.getByTestId("card")).queryByRole("tooltip"),
    ).toBeNull();
  });

  it.each([
    ["top", { start: 100, maxWidth: 290, bottom: 644 }, "marginBottom"],
    ["bottom", { start: 100, maxWidth: 290, top: 248 }, "marginTop"],
    ["left", { top: 200, end: 290, maxWidth: 100 }, "marginRight"],
    ["right", { top: 200, start: 140, maxWidth: 250 }, "marginLeft"],
  ] as const)(
    "sits against the %s of the trigger, a gap away, with the room to the edge of the screen",
    (side, place, gap) => {
      renderInApp(
        <Tooltip label="Save the draft" side={side}>
          {saveButton()}
        </Tooltip>,
      );
      show();
      // a 390 by 844 window, the trigger 40 by 48 at (100, 200): above and below, the tooltip is level with
      // the trigger's start edge; beside it, with its top
      expect(placement()).toEqual({ position: "absolute", ...place });
      expect(
        StyleSheet.flatten(screen.getByRole("tooltip").props.style),
      ).toMatchObject({ [gap]: 8 });
    },
  );

  it("is level with the trigger's end edge when the trigger is in the far corner of the screen", () => {
    jest
      .spyOn(View.prototype, "measureInWindow")
      .mockImplementation((callback: (...place: number[]) => void) =>
        callback(334, 60, 40, 48),
      );
    renderInApp(
      <Tooltip label="Save the draft" side="bottom">
        {saveButton()}
      </Tooltip>,
    );
    show();
    // 16 dp from the end of the screen, growing back toward its start: it stays on screen
    expect(placement()).toEqual({
      position: "absolute",
      end: 16,
      maxWidth: 374,
      top: 108,
    });
  });

  it("is placed from the right in an app that is laid out right to left", () => {
    jest.replaceProperty(I18nManager, "isRTL", true);
    jest
      .spyOn(View.prototype, "measureInWindow")
      .mockImplementation((callback: (...place: number[]) => void) =>
        callback(250, 200, 40, 48),
      );
    renderInApp(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    show();
    // the trigger's start edge is its right one, 100 dp from the right of the screen
    expect(placement()).toEqual({
      position: "absolute",
      start: 100,
      maxWidth: 290,
      bottom: 644,
    });
  });

  it("is drawn in the window of the dialog its trigger is in", () => {
    render(
      <OverlayHost>
        <OverlayWindow visible>
          <Tooltip label="Save the draft">{saveButton()}</Tooltip>
          <OverlayHost />
        </OverlayWindow>
      </OverlayHost>,
    );
    show();
    let element = screen.getByRole("tooltip").parent;

    while (element && element.type !== "Modal") {
      element = element.parent;
    }
    expect(element?.type).toBe("Modal");
  });

  it("sits where the press landed when the trigger gives no view to measure", () => {
    const Name = ({ onLongPress }: { onLongPress?: () => void }) => (
      <Text testID="name" onLongPress={onLongPress}>
        Ada
      </Text>
    );

    renderInApp(
      <Tooltip label="Opens the profile">
        <Name />
      </Tooltip>,
    );
    fireEvent(screen.getByTestId("name"), "longPress", TOUCH);
    expect(placement()).toEqual({
      position: "absolute",
      start: 50,
      maxWidth: 340,
      bottom: 784,
    });
  });

  it("keeps the trigger's own ref", () => {
    const ref = jest.fn();

    renderInApp(
      <Tooltip label="Save the draft">{saveButton({ ref })}</Tooltip>,
    );
    expect(ref).toHaveBeenCalledWith(
      expect.objectContaining({ props: expect.anything() }),
    );
  });

  it("runs the cleanup the trigger's callback ref returns, once, and never calls that ref with null", () => {
    const cleanup = jest.fn();
    const ref = jest.fn(() => cleanup);
    const { unmount } = renderInApp(
      <Tooltip label="Save the draft">{saveButton({ ref })}</Tooltip>,
    );

    expect(ref).toHaveBeenCalledTimes(1);
    expect(cleanup).not.toHaveBeenCalled();
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(ref).toHaveBeenCalledTimes(1);
  });

  it("calls the trigger's callback ref with null, and clears its ref object, as it unmounts", () => {
    const callback = jest.fn();
    const object = createRef<View>();
    const { unmount } = renderInApp(
      <>
        <Tooltip label="Save the draft">
          {saveButton({ ref: callback })}
        </Tooltip>
        <Tooltip label="Save a copy">{saveButton({ ref: object })}</Tooltip>
      </>,
    );

    expect(object.current).not.toBeNull();
    unmount();
    expect(callback).toHaveBeenCalledTimes(2);
    expect(callback).toHaveBeenLastCalledWith(null);
    expect(object.current).toBeNull();
  });

  it("shows nothing in an app that mounts no OverlayHost, says why in development, and still reaches a screen reader", () => {
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);

    render(<Tooltip label="Save the draft">{saveButton()}</Tooltip>);
    show();
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("wrap the app in <OverlayHost>"),
    );
    expect(
      screen.getByRole("button", { name: "Save" }).props.accessibilityHint,
    ).toBe("Save the draft");
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      "Save the draft",
    );
  });
});
