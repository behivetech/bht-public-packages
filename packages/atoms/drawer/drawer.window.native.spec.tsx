import { OverlayHost, OverlayPortal } from "@behivetech/blocks.core/native";
import { render, screen, within } from "@testing-library/react-native";
import { type ReactElement } from "react";
import { StyleSheet, Text } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { Drawer } from "./drawer.native";

/** A phone held upright: the status bar and the notch at the top, the home indicator at the bottom. */
const UPRIGHT = { top: 47, right: 0, bottom: 34, left: 0 };

/** Renders under the insets the app's `SafeAreaProvider` would give. */
const renderWithInsets = (ui: ReactElement, insets = UPRIGHT) =>
  render(
    <SafeAreaInsetsContext.Provider value={insets}>
      {ui}
    </SafeAreaInsetsContext.Provider>,
  );

/** The style of the whole-screen layer the panel sits in, as the device applies it. */
const layerStyle = () =>
  StyleSheet.flatten(screen.getByLabelText("Filters").props.style);

/** The nearest element above this one that React Native draws (a host view), skipping components. */
const hostParent = (element: ReturnType<typeof screen.getByText> | null) => {
  let parent: ReturnType<typeof screen.getByText> | null =
    element?.parent ?? null;

  while (parent && typeof parent.type !== "string") {
    parent = parent.parent;
  }

  return parent;
};

/** The style of the panel, as the device applies it: the view that holds the header (the close button's row). */
const panelStyle = () =>
  StyleSheet.flatten(
    hostParent(hostParent(screen.getByRole("button", { name: "Close" })))?.props
      .style,
  );

describe("Drawer (native): safe area", () => {
  it.each([
    [
      "top",
      { paddingTop: 47, paddingLeft: 12, paddingRight: 12 },
      ["paddingBottom"],
    ],
    [
      "left",
      { paddingTop: 47, paddingLeft: 12, paddingBottom: 34 },
      ["paddingRight"],
    ],
    [
      "right",
      { paddingTop: 47, paddingRight: 12, paddingBottom: 34 },
      ["paddingLeft"],
    ],
    [
      "bottom",
      { paddingBottom: 34, paddingLeft: 12, paddingRight: 12 },
      ["paddingTop"],
    ],
  ] as const)(
    "a panel on the %s reaches the edges it touches and pads its content by their insets",
    (placement, padded, untouched) => {
      renderWithInsets(
        <Drawer title="Filters" placement={placement} onClose={jest.fn()}>
          <Text>Panel</Text>
        </Drawer>,
        { top: 47, right: 12, bottom: 34, left: 12 },
      );
      const panel = panelStyle();

      expect(panel).toMatchObject(padded);
      untouched.forEach((edge) => expect(panel).not.toHaveProperty(edge));
      // the layer has no inset of its own, so the panel runs under the status bar and the home indicator
      expect(layerStyle()).not.toHaveProperty("paddingTop");
      expect(layerStyle()).not.toHaveProperty("paddingBottom");
    },
  );

  it("pads the panel without a backdrop too, where it is drawn over the screen it is in", () => {
    renderWithInsets(
      <Drawer
        title="Filters"
        placement="right"
        backdrop={false}
        onClose={jest.fn()}
      >
        <Text>Panel</Text>
      </Drawer>,
    );
    expect(panelStyle()).toMatchObject({ paddingTop: 47, paddingBottom: 34 });
  });

  it("has no padding outside a SafeAreaProvider, as before", () => {
    render(
      <Drawer title="Filters" placement="left" onClose={jest.fn()}>
        <Text>Panel</Text>
      </Drawer>,
    );
    const panel = panelStyle();

    expect(panel).not.toHaveProperty("paddingTop");
    expect(panel).not.toHaveProperty("paddingBottom");
  });
});

describe("Drawer (native): the overlay layer of its window", () => {
  /** What each child of the drawer draws, of the two texts, in the order the drawer draws its children. */
  const drawnInDrawer = () =>
    screen
      .getByLabelText("Filters")
      .children.map((child) =>
        typeof child === "string"
          ? []
          : ["Panel", "Saved"].filter((text) =>
              within(child).queryByText(text),
            ),
      )
      .filter((texts) => texts.length > 0);

  it("draws a toast that is shown while it is open inside the drawer, above its panel", () => {
    render(
      <OverlayHost>
        <OverlayPortal>
          <Text>Saved</Text>
        </OverlayPortal>
        <Drawer title="Filters" placement="right" onClose={jest.fn()}>
          <Text>Panel</Text>
        </Drawer>
      </OverlayHost>,
    );
    // inside the dialog, so a screen reader that stays in the drawer reaches it; after the panel, so it is on top
    expect(drawnInDrawer()).toEqual([["Panel"], ["Saved"]]);
    expect(screen.getAllByText("Saved")).toHaveLength(1);
  });

  it("has no layer of its own without a backdrop: it is in the app's window, whose layer is drawn above it", () => {
    render(
      <OverlayHost>
        <Drawer
          title="Filters"
          placement="right"
          backdrop={false}
          onClose={jest.fn()}
        >
          <Text>Panel</Text>
        </Drawer>
        <OverlayPortal>
          <Text>Saved</Text>
        </OverlayPortal>
      </OverlayHost>,
    );
    expect(drawnInDrawer()).toEqual([["Panel"]]);
    expect(screen.getByText("Saved")).toBeTruthy();
  });
});
