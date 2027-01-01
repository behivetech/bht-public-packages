import { fireEvent, render, screen } from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { Gallery } from "./gallery.native";
import { type GalleryImage } from "./gallery-types";

const IMAGES: GalleryImage[] = [
  { src: "https://example.com/a.jpg", alt: "Lake", width: 400, height: 300 },
  { src: "https://example.com/b.jpg", alt: "Ridge", width: 300, height: 400 },
];

/** A phone held upright: the status bar and the notch at the top, the home indicator at the bottom. */
const UPRIGHT = { top: 47, right: 0, bottom: 34, left: 0 };

/** The style of the screen the lightbox fills, as the device applies it: the dialog named by the counter. */
const lightboxStyle = () =>
  StyleSheet.flatten(screen.getByLabelText("Image 1 of 2").props.style);

describe("Gallery lightbox (native): safe area", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("starts its top bar below the status bar and ends its steps above the home indicator", () => {
    render(
      <SafeAreaInsetsContext.Provider value={UPRIGHT}>
        <Gallery images={IMAGES} />
      </SafeAreaInsetsContext.Provider>,
    );
    fireEvent.press(screen.getByRole("button", { name: "Lake" }));
    // the lightbox is a fullscreen modal: the screen it fills is padded by the insets, top bar first
    expect(lightboxStyle()).toMatchObject({
      position: "absolute",
      top: 0,
      bottom: 0,
      flexDirection: "column",
      paddingTop: 47,
      paddingBottom: 34,
    });
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Next image" })).toBeTruthy();
  });

  it("fills the screen as before outside a SafeAreaProvider", () => {
    render(<Gallery images={IMAGES} />);
    fireEvent.press(screen.getByRole("button", { name: "Lake" }));
    const style = lightboxStyle();

    expect(style).toMatchObject({ position: "absolute", top: 0, bottom: 0 });
    expect(style).not.toHaveProperty("paddingTop");
    expect(style).not.toHaveProperty("paddingBottom");
  });
});
