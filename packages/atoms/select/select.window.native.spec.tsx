import { OverlayHost, OverlayPortal } from "@behivetech/blocks.core/native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { type ReactElement } from "react";
import { StyleSheet, Text } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { Select } from "./select.native";

const OPTIONS = [
  { label: "One", value: "1" },
  { label: "Two", value: "2" },
];

/** A phone held upright: the status bar and the notch at the top, the home indicator at the bottom. */
const UPRIGHT = { top: 47, right: 0, bottom: 34, left: 0 };

/** Renders under the insets the app's `SafeAreaProvider` would give, and opens the sheet. */
const openWithInsets = (ui: ReactElement, insets = UPRIGHT) => {
  render(
    <SafeAreaInsetsContext.Provider value={insets}>
      {ui}
    </SafeAreaInsetsContext.Provider>,
  );
  fireEvent.press(screen.getByRole("combobox"));
};

/** The style of the options sheet, as the device applies it: the first view around the scrolling list of options. */
const sheetStyle = () => {
  let element = screen.getAllByRole("option")[0]?.parent;

  while (element && element.type !== "RCTScrollView") {
    element = element.parent;
  }
  element = element?.parent;
  while (element && typeof element.type !== "string") {
    element = element.parent;
  }

  return StyleSheet.flatten(element?.props.style);
};

describe("Select (native): safe area", () => {
  it("floats its sheet above the home indicator", () => {
    openWithInsets(<Select options={OPTIONS} accessibilityLabel="Count" />);
    expect(sheetStyle()).toMatchObject({ marginBottom: 34, marginTop: 47 });
  });

  it("keeps the sheet clear of a notch on the side when the phone is held sideways", () => {
    openWithInsets(<Select options={OPTIONS} accessibilityLabel="Count" />, {
      top: 0,
      right: 47,
      bottom: 21,
      left: 47,
    });
    const style = sheetStyle();

    expect(style).toMatchObject({
      marginLeft: 47,
      marginRight: 47,
      marginBottom: 21,
    });
    expect(style).not.toHaveProperty("marginTop");
  });

  it("lets a margin in `sheetStyle` win over the inset of that edge", () => {
    openWithInsets(
      <Select
        options={OPTIONS}
        accessibilityLabel="Count"
        sheetStyle={{ marginBottom: 4 }}
      />,
    );
    expect(sheetStyle()).toMatchObject({ marginBottom: 4 });
  });

  it("sits as before outside a SafeAreaProvider", () => {
    render(<Select options={OPTIONS} accessibilityLabel="Count" />);
    fireEvent.press(screen.getByRole("combobox"));
    const style = sheetStyle();

    expect(style).not.toHaveProperty("marginBottom");
    expect(style).not.toHaveProperty("marginTop");
  });
});

describe("Select (native): the overlay layer of its window", () => {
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

  it("draws a toast that is shown while the sheet is open in the sheet's window, and in the app again once it closes", () => {
    render(
      <OverlayHost>
        <OverlayPortal>
          <Text>Saved</Text>
        </OverlayPortal>
        <Select options={OPTIONS} accessibilityLabel="Count" />
      </OverlayHost>,
    );
    expect(windowOf("Saved")).toBeUndefined();
    fireEvent.press(screen.getByRole("combobox"));
    expect(windowOf("Saved")).toBeDefined();
    expect(windowOf("Saved")).toBe(windowOf("One"));
    // the layer is inside the view VoiceOver stays in, so a screen reader reaches the toast too
    expect(screen.getByText("Saved")).toBeTruthy();
    fireEvent.press(screen.getByRole("option", { name: "One" }));
    expect(windowOf("Saved")).toBeUndefined();
    expect(screen.getAllByText("Saved")).toHaveLength(1);
  });
});
