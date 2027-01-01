import { fireEvent, render, screen } from "@testing-library/react-native";
import {
  Dimensions,
  Image,
  Linking,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { HeroBanner } from "./hero-banner.native";

const windowOf = (width: number) =>
  jest
    .spyOn(Dimensions, "get")
    .mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });

describe("HeroBanner (native)", () => {
  beforeEach(() => {
    windowOf(800);
    jest.spyOn(Linking, "openURL").mockResolvedValue(true).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("draws the headline as a heading, with the supporting text under it", () => {
    render(<HeroBanner headline="Camp awaits" subtext="Book a bed" />);

    expect(screen.getByRole("heading", { name: "Camp awaits" })).toBeTruthy();
    expect(screen.getByText("Book a bed")).toBeTruthy();
  });

  it("takes the image URL as given, behind a scrim", () => {
    render(
      <HeroBanner imageUrl="https://example.com/hero.jpg" headline="Hi" />,
    );
    const background = screen.UNSAFE_getByType(Image);

    expect(background.props.source).toEqual({
      uri: "https://example.com/hero.jpg",
    });
    expect(background.props.resizeMode).toBe("cover");
  });

  it("fills the banner with the image, under the scrim and the content, with a plain Image", () => {
    render(
      <HeroBanner
        testID="hero"
        imageUrl="https://example.com/hero.jpg"
        headline="Hi"
      />,
    );
    const hero = screen.getByTestId("hero");
    const [image, scrim] = hero.children as unknown as Array<{
      type: unknown;
      props: { style?: object; accessible?: boolean };
    }>;

    // the first child, so everything else draws over it
    expect(image.type).toBe(Image);
    const imageStyle = StyleSheet.flatten(image.props.style);

    expect(imageStyle).toMatchObject({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
    // the insets alone stretch it: a width or height of 100% is read against the banner without its padding, and
    // left the image short on the right and at the bottom
    expect(imageStyle).not.toHaveProperty("width");
    expect(imageStyle).not.toHaveProperty("height");
    // decoration: it is no stop for a screen reader
    expect(image.props.accessible).toBe(false);
    expect(StyleSheet.flatten(scrim.props.style)).toMatchObject({
      position: "absolute",
      opacity: 0.4,
    });
    // the banner itself is a plain view: React Native's ImageBackground is deprecated
    expect(hero.type).toBe("View");
  });

  it("shows the phone image on a narrow window and the main one otherwise", () => {
    const props = {
      imageUrl: "https://example.com/wide.jpg",
      imageUrlPhone: "https://example.com/tall.jpg",
    };

    windowOf(390);
    const { unmount } = render(<HeroBanner {...props} />);
    expect(screen.UNSAFE_getByType(Image).props.source.uri).toBe(
      props.imageUrlPhone,
    );
    unmount();
    windowOf(800);
    render(<HeroBanner {...props} />);
    expect(screen.UNSAFE_getByType(Image).props.source.uri).toBe(
      props.imageUrl,
    );
  });

  it("falls back to the main image when there is no phone image", () => {
    windowOf(390);
    render(<HeroBanner imageUrl="https://example.com/wide.jpg" />);

    expect(screen.UNSAFE_getByType(Image).props.source.uri).toBe(
      "https://example.com/wide.jpg",
    );
  });

  it("draws the scrim color under the scrim without an imageUrl, as the web does", () => {
    render(<HeroBanner headline="Hi" testID="hero" />);

    expect(screen.UNSAFE_queryByType(Image)).toBeNull();
    expect(
      StyleSheet.flatten(screen.getByTestId("hero").props.style)
        .backgroundColor,
    ).toBeDefined();
    expect(
      screen.UNSAFE_getAllByType(View).some((view) => {
        const style = StyleSheet.flatten(view.props.style);

        return style?.position === "absolute" && style.opacity === 0.4;
      }),
    ).toBe(true);
  });

  it("opens a call-to-action with a URL scheme and reports it to onCtaPress", () => {
    const onCtaPress = jest.fn();

    render(
      <HeroBanner
        ctaButtons={[{ label: "Visit", href: "https://example.com/camp" }]}
        onCtaPress={onCtaPress}
      />,
    );
    fireEvent.press(screen.getByRole("link", { name: "Visit" }));

    expect(Linking.openURL).toHaveBeenCalledWith("https://example.com/camp");
    expect(onCtaPress).toHaveBeenCalledWith({
      label: "Visit",
      href: "https://example.com/camp",
    });
  });

  it("only reports a relative call-to-action, which the app navigates to", () => {
    const onCtaPress = jest.fn();

    render(
      <HeroBanner
        ctaButtons={[{ label: "Book", href: "/booking" }]}
        onCtaPress={onCtaPress}
      />,
    );
    fireEvent.press(screen.getByRole("link", { name: "Book" }));

    expect(onCtaPress).toHaveBeenCalledTimes(1);
    expect(Linking.openURL).not.toHaveBeenCalled();
  });

  it("skips a call-to-action missing its label or href", () => {
    render(
      <HeroBanner
        ctaButtons={[
          { label: "Book" },
          { href: "/x" },
          { label: "Go", href: "/go" },
        ]}
      />,
    );

    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("gives a secondary call-to-action the look of an outline", () => {
    render(
      <HeroBanner
        ctaButtons={[
          { label: "Primary", href: "/a" },
          { label: "Secondary", href: "/b", variant: "secondary" },
        ]}
      />,
    );
    const primary = StyleSheet.flatten(
      screen.getByRole("link", { name: "Primary" }).props.style,
    );
    const secondary = StyleSheet.flatten(
      screen.getByRole("link", { name: "Secondary" }).props.style,
    );

    expect(primary.backgroundColor).not.toBe("transparent");
    expect(secondary.backgroundColor).toBe("transparent");
    expect(secondary.borderTopWidth).toBe(1);
    // the web's outline is `onScrim` at 70%
    expect(secondary.borderTopColor).toBe("rgba(255, 255, 255, 0.7)");
    expect(secondary.borderRadius).toBe(primary.borderRadius);
  });

  it("draws children given as a string in a Text, and an element as it is", () => {
    const { unmount } = render(<HeroBanner>Free text</HeroBanner>);
    expect(screen.getByText("Free text")).toBeTruthy();
    unmount();
    render(
      <HeroBanner>
        <Text>Element</Text>
      </HeroBanner>,
    );
    expect(screen.getByText("Element")).toBeTruthy();
  });

  it("aligns the headline and the supporting text, not only the content view", () => {
    const textAlign = (name: string) =>
      StyleSheet.flatten(screen.getByText(name).props.style).textAlign;
    const { unmount } = render(<HeroBanner headline="Head" subtext="Sub" />);

    expect(textAlign("Head")).toBe("center");
    expect(textAlign("Sub")).toBe("center");
    unmount();
    const right = render(
      <HeroBanner align="right" headline="Head" subtext="Sub" />,
    );
    expect(textAlign("Head")).toBe("right");
    expect(textAlign("Sub")).toBe("right");
    right.unmount();
    render(<HeroBanner align="left" headline="Head" subtext="Sub" />);
    expect(textAlign("Head")).toBe("left");
    expect(textAlign("Sub")).toBe("left");
  });

  it("clips a call-to-action to its pill", () => {
    render(<HeroBanner ctaButtons={[{ label: "Go", href: "/go" }]} />);

    expect(
      StyleSheet.flatten(screen.getByRole("link", { name: "Go" }).props.style)
        .overflow,
    ).toBe("hidden");
  });
});

describe("HeroBanner (native): a call-to-action", () => {
  it("is a link at least 48 dp tall", () => {
    render(<HeroBanner ctaButtons={[{ label: "Go", href: "/go" }]} />);
    const cta = screen.getByRole("link", { name: "Go" });

    expect(cta.props.role).toBe("link");
    // 12 dp of padding above and below a 24 dp line
    expect(StyleSheet.flatten(cta.props.style)).toMatchObject({
      minHeight: 48,
      paddingTop: 12,
      paddingBottom: 12,
      lineHeight: 24,
    });
  });
});
