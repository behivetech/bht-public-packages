import { OverlayHost, OverlayPortal } from "@behivetech/blocks.core/native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { type ReactElement } from "react";
import { I18nManager, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { DropdownMenu } from "./dropdown-menu.native";

const trigger = (
  <Pressable role="button">
    <Text>Menu</Text>
  </Pressable>
);
const ITEMS = [
  { id: "rename", label: "Rename" },
  { id: "delete", label: "Delete" },
];

/** A phone held upright: the status bar and the notch at the top, the home indicator at the bottom. */
const UPRIGHT = { top: 47, right: 0, bottom: 34, left: 0 };
type Rect = readonly [x: number, y: number, width: number, height: number];
/** The menu's window, which its layer fills. */
const LAYER: Rect = [0, 0, 390, 844];

/** What `measureInWindow` reports: the layer for the view a screen reader stays in, the trigger for any other. */
const measureTriggerAt = (place: Rect, layer: Rect = LAYER) =>
  jest.spyOn(View.prototype, "measureInWindow").mockImplementation(function (
    this: { props: { accessibilityViewIsModal?: boolean } },
    callback: (...rect: Rect) => void,
  ) {
    callback(...(this.props.accessibilityViewIsModal ? layer : place));
  });

/** The menu: a `View` with the `menu` role, which is no accessibility element of its own, so a role query skips it. */
const menuView = () => {
  const [menu] = screen
    .UNSAFE_getAllByProps({ role: "menu" })
    .filter((node) => typeof node.type === "string");

  if (menu === undefined) {
    throw new Error("no open menu");
  }

  return menu;
};

/**
 * Opens the menu under the insets a `SafeAreaProvider` would give, then lays out its layer and the menu (200 by 120
 * dp unless asked), as a device does.
 */
const openMenu = (
  ui: ReactElement,
  { insets = UPRIGHT, width = 200, height = 120 } = {},
) => {
  render(
    <SafeAreaInsetsContext.Provider value={insets}>
      {ui}
    </SafeAreaInsetsContext.Provider>,
  );
  fireEvent.press(screen.getByRole("button", { name: "Menu" }));
  fireEvent(
    screen.UNSAFE_getByProps({ accessibilityViewIsModal: true }),
    "layout",
  );
  fireEvent(menuView(), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width, height } },
  });
};

/** The style of the menu, as the device applies it. */
const menuStyle = () => StyleSheet.flatten(menuView().props.style);

afterEach(() => {
  jest.restoreAllMocks();
});

describe("DropdownMenu (native): anchored to its trigger", () => {
  it("is hidden until it has been laid out, then sits below its trigger, level with its start edge", () => {
    measureTriggerAt([16, 100, 120, 40]);
    render(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Menu" }));
    expect(menuStyle().opacity).toBe(0);
    fireEvent(
      screen.UNSAFE_getByProps({ accessibilityViewIsModal: true }),
      "layout",
    );
    fireEvent(menuView(), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 120 } },
    });
    // 4 dp below the trigger, with the room down to 8 dp above the bottom of the screen
    expect(menuStyle()).toMatchObject({
      position: "absolute",
      top: 144,
      start: 16,
      maxHeight: 692,
    });
    expect(menuStyle().opacity).toBeUndefined();
  });

  it("flips above its trigger when it does not fit below, and stays clear of the home indicator and the notch", () => {
    measureTriggerAt([16, 700, 120, 40]);
    openMenu(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
    );
    // 58 dp below the trigger before the home indicator, 641 above it below the notch
    expect(menuStyle()).toMatchObject({ bottom: 148, maxHeight: 641 });
    expect(menuStyle()).not.toHaveProperty("top");
  });

  it("lines up with the trigger's center or end edge, and is moved back inside the safe area", () => {
    measureTriggerAt([300, 100, 60, 40]);
    openMenu(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={jest.fn()}
        align="end"
      />,
    );
    // its end edge on the trigger's
    expect(menuStyle()).toMatchObject({ start: 160 });
    screen.unmount();
    openMenu(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
      { insets: { top: 0, right: 47, bottom: 21, left: 47 } },
    );
    // level with the trigger's start edge it would end past the notch on the right: it ends 8 dp before it
    expect(menuStyle()).toMatchObject({ start: 135, maxWidth: 280 });
  });

  it("lines up with the right edge of its trigger in an app laid out right to left", () => {
    jest.replaceProperty(I18nManager, "isRTL", true);
    measureTriggerAt([250, 100, 120, 40]);
    openMenu(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
    );
    // the trigger's start edge is its right one, 20 dp from the right of the screen
    expect(menuStyle()).toMatchObject({ start: 20 });
  });

  it("holds a menu wider than its room to it, inside the screen, right to left too", () => {
    jest.replaceProperty(I18nManager, "isRTL", true);
    // a phone 320 dp wide, and a label that makes the menu as wide as the screen
    measureTriggerAt([200, 100, 100, 40], [0, 0, 320, 640]);
    openMenu(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
      { width: 320 },
    );
    // 304 dp of room, 8 dp in from each edge: drawn from 8 to 312, not past the right edge
    expect(menuStyle()).toMatchObject({ start: 8, maxWidth: 304 });
  });

  it("sizes its button to the trigger, so the menu lines up with the trigger and the rest of the line does not open it", () => {
    render(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
    );
    expect(
      StyleSheet.flatten(
        screen.getByRole("button", { name: "Menu" }).props.style,
      ),
    ).toMatchObject({ alignSelf: "flex-start" });
  });

  it("lets a place in `style` win over the one worked out for it", () => {
    measureTriggerAt([16, 100, 120, 40]);
    openMenu(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={jest.fn()}
        style={{ top: 200 }}
      />,
    );
    expect(menuStyle()).toMatchObject({ top: 200 });
  });
});

describe("DropdownMenu (native): the overlay layer of its window", () => {
  /** The native window (`Modal`) an element is drawn in, or `undefined` for the app's own. */
  const windowOf = (text: string) => {
    let element = screen.getByText(text, {
      includeHiddenElements: true,
    }).parent;

    while (element && element.type !== "Modal") {
      element = element.parent;
    }

    return element ?? undefined;
  };

  it("draws a toast that is shown while the menu is open in the menu's window, and in the app again once it closes", () => {
    render(
      <OverlayHost>
        <OverlayPortal>
          <Text>Saved</Text>
        </OverlayPortal>
        <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />
      </OverlayHost>,
    );
    expect(windowOf("Saved")).toBeUndefined();
    fireEvent.press(screen.getByRole("button", { name: "Menu" }));
    expect(windowOf("Saved")).toBeDefined();
    expect(windowOf("Saved")).toBe(windowOf("Rename"));
    // the layer is inside the view VoiceOver stays in, so a screen reader reaches the toast too
    expect(screen.getByText("Saved")).toBeTruthy();
    fireEvent.press(screen.getByRole("menuitem", { name: "Rename" }));
    expect(windowOf("Saved")).toBeUndefined();
    expect(screen.getAllByText("Saved")).toHaveLength(1);
  });
});
