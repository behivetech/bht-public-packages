import { OverlayHost, OverlayPortal } from "@behivetech/blocks.core/native";
import { render, screen, within } from "@testing-library/react-native";
import { type ReactElement } from "react";
import { StyleSheet, Text } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { Modal } from "./modal.native";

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
const layerStyle = (name: string) =>
  StyleSheet.flatten(screen.getByLabelText(name).props.style);

describe("Modal (native): safe area", () => {
  it("keeps the panel clear of the status bar and the home indicator", () => {
    renderWithInsets(
      <Modal title="Settings" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(layerStyle("Settings")).toMatchObject({
      paddingTop: 47,
      paddingBottom: 34,
    });
  });

  it("starts a fullscreen modal's top bar below the status bar, and ends its content above the home indicator", () => {
    renderWithInsets(
      <Modal size="fullscreen" title="Gallery" onClose={jest.fn()}>
        <Text>Photo</Text>
      </Modal>,
    );
    // the layer fills the screen and stacks the top bar and the content inside its padding
    expect(layerStyle("Gallery")).toMatchObject({
      position: "absolute",
      top: 0,
      bottom: 0,
      flexDirection: "column",
      paddingTop: 47,
      paddingBottom: 34,
    });
  });

  it("keeps clear of a notch on the side when the phone is held sideways", () => {
    renderWithInsets(
      <Modal title="Settings" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
      { top: 0, right: 0, bottom: 21, left: 47 },
    );
    const style = layerStyle("Settings");

    expect(style).toMatchObject({ paddingLeft: 47, paddingBottom: 21 });
    expect(style).not.toHaveProperty("paddingTop");
    expect(style).not.toHaveProperty("paddingRight");
  });

  it("lets a padding in `style` win over the inset of that edge", () => {
    renderWithInsets(
      <Modal title="Settings" onClose={jest.fn()} style={{ paddingTop: 8 }}>
        <Text>Body</Text>
      </Modal>,
    );
    expect(layerStyle("Settings")).toMatchObject({
      paddingTop: 8,
      paddingBottom: 34,
    });
  });

  it("fills the screen as before outside a SafeAreaProvider", () => {
    render(
      <Modal title="Settings" onClose={jest.fn()}>
        <Text>Body</Text>
      </Modal>,
    );
    const style = layerStyle("Settings");

    expect(style).toMatchObject({ position: "absolute", top: 0, bottom: 0 });
    expect(style).not.toHaveProperty("paddingTop");
    expect(style).not.toHaveProperty("paddingBottom");
  });
});

describe("Modal (native): the overlay layer of its window", () => {
  /** An app with its overlay host, a toast shown from the app's own screen, and a modal that may be open. */
  const App = ({ open }: { open: boolean }) => (
    <OverlayHost>
      <OverlayPortal>
        <Text>Saved</Text>
      </OverlayPortal>
      {open && (
        <Modal title="Settings" onClose={jest.fn()}>
          <Text>Body</Text>
        </Modal>
      )}
    </OverlayHost>
  );
  /** What each child of the dialog draws, of the two texts, in the order the dialog draws its children. */
  const drawnInDialog = () =>
    screen
      .getByLabelText("Settings")
      .children.map((child) =>
        typeof child === "string"
          ? []
          : ["Body", "Saved"].filter((text) => within(child).queryByText(text)),
      )
      .filter((texts) => texts.length > 0);

  it("draws a toast that is shown while it is open inside the dialog, above its content", () => {
    render(<App open />);
    // inside the dialog, so a screen reader that stays in the dialog reaches it; after the panel, so it is on top
    expect(drawnInDialog()).toEqual([["Body"], ["Saved"]]);
    expect(screen.getAllByText("Saved")).toHaveLength(1);
  });

  it("draws the toast in the app again once it has closed", () => {
    const { rerender } = render(<App open />);

    rerender(<App open={false} />);
    expect(screen.queryByLabelText("Settings")).toBeNull();
    expect(screen.getAllByText("Saved")).toHaveLength(1);
  });

  it("draws a tooltip that is shown while it is open inside the dialog too", () => {
    render(
      <OverlayHost>
        <Modal title="Settings" onClose={jest.fn()}>
          <OverlayPortal
            anchor={{ x: 40, y: 300, width: 44, height: 44, side: "top" }}
          >
            <Text>Tip</Text>
          </OverlayPortal>
        </Modal>
      </OverlayHost>,
    );
    expect(
      within(screen.getByLabelText("Settings")).getByText("Tip"),
    ).toBeTruthy();
  });

  it("draws the toast above it in an app that mounts no OverlayHost too: its window has a layer of its own", () => {
    render(
      <>
        <OverlayPortal>
          <Text>Saved</Text>
        </OverlayPortal>
        <Modal title="Settings" onClose={jest.fn()}>
          <Text>Body</Text>
        </Modal>
      </>,
    );
    expect(drawnInDialog()).toEqual([["Body"], ["Saved"]]);
  });
});
