import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Image, Linking, StyleSheet, Text } from "react-native";
import { ImageCard } from "./image-card.native";

const photo = (uri = "https://example.com/a.jpg", alt = "A cabin") => (
  <Image testID="photo" source={{ uri }} alt={alt} />
);

describe("ImageCard (native)", () => {
  afterEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("renders the image, the title as a heading, the subtitle and the meta", () => {
    render(
      <ImageCard
        media={photo()}
        title="Lakeside cabin"
        subtitle="Sleeps 6"
        meta={<Text>$240</Text>}
      />,
    );
    expect(screen.getByTestId("photo")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Lakeside cabin" }),
    ).toBeTruthy();
    expect(screen.getByText("Sleeps 6")).toBeTruthy();
    expect(screen.getByText("$240")).toBeTruthy();
  });

  it("wraps a text meta in Text and clamps the title and the subtitle", () => {
    render(
      <ImageCard
        media={photo()}
        title="Cabin"
        subtitle="Sleeps 6"
        meta="$240"
      />,
    );
    expect(screen.getByText("$240").type).toBe("Text");
    expect(screen.getByText("Cabin").props.numberOfLines).toBe(2);
    expect(screen.getByText("Sleeps 6").props.numberOfLines).toBe(1);
  });

  it("sizes the image to fill the box, then keeps the style the image was given", () => {
    render(
      <ImageCard
        media={
          <Image
            testID="photo"
            source={{ uri: "https://example.com/a.jpg" }}
            style={{ opacity: 0.9 }}
          />
        }
        title="Cabin"
      />,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId("photo").props.style),
    ).toMatchObject({
      width: "100%",
      height: "100%",
      opacity: 0.9,
    });
  });

  it("holds the aspect ratio of the box", () => {
    render(<ImageCard media={photo()} title="Cabin" aspectRatio="3/2" />);
    let box = screen.getByTestId("photo").parent;

    while (box && !StyleSheet.flatten(box.props.style)?.aspectRatio) {
      box = box.parent;
    }
    expect(StyleSheet.flatten(box?.props.style)).toMatchObject({
      aspectRatio: 1.5,
    });
  });

  it("is a static card with no press when it has neither href nor onPress", () => {
    render(<ImageCard media={photo()} title="Cabin" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("swaps an image that failed for a labeled fallback, and a new source clears it", () => {
    const { rerender } = render(
      <ImageCard
        media={photo()}
        title="Cabin"
        unavailableLabel="Photo missing"
      />,
    );

    fireEvent(screen.getByTestId("photo"), "error");
    expect(screen.queryByTestId("photo")).toBeNull();
    expect(
      screen.getByRole("img", { name: "Photo missing: A cabin" }),
    ).toBeTruthy();

    rerender(
      <ImageCard
        media={photo("https://example.com/b.jpg")}
        title="Cabin"
        unavailableLabel="Photo missing"
      />,
    );
    expect(screen.getByTestId("photo")).toBeTruthy();
    expect(screen.queryByRole("img", { name: /Photo missing/ })).toBeNull();
  });

  it("calls the image's own onError too", () => {
    const onError = jest.fn();

    render(
      <ImageCard
        media={
          <Image
            testID="photo"
            source={{ uri: "https://example.com/a.jpg" }}
            onError={onError}
          />
        }
        title="Cabin"
      />,
    );
    fireEvent(screen.getByTestId("photo"), "error");
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("uses the default fallback label with no alt text", () => {
    render(
      <ImageCard
        media={
          <Image testID="photo" source={{ uri: "https://example.com/a.jpg" }} />
        }
        title="Cabin"
      />,
    );
    fireEvent(screen.getByTestId("photo"), "error");
    expect(screen.getByRole("img", { name: "Image unavailable" })).toBeTruthy();
  });

  it("is a link named by its title, and opens an address with a scheme after onPress", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const onPress = jest.fn();

    render(
      <ImageCard
        media={photo()}
        title="Cabin"
        href="https://example.com/cabin"
        onPress={onPress}
      />,
    );
    await act(async () =>
      fireEvent.press(screen.getByRole("link", { name: "Cabin" })),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith("https://example.com/cabin");
  });

  it("only calls onPress for a relative address, which has no router here", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const onPress = jest.fn();

    render(
      <ImageCard
        media={photo()}
        title="Cabin"
        href="/stays/cabin"
        onPress={onPress}
      />,
    );
    await act(async () =>
      fireEvent.press(screen.getByRole("link", { name: "Cabin" })),
    );
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });

  it("is a button when it has onPress and no href", () => {
    render(<ImageCard media={photo()} title="Cabin" onPress={jest.fn()} />);
    expect(screen.getByRole("button", { name: "Cabin" })).toBeTruthy();
  });

  it("lets the caller's accessibility label name the pressable card", () => {
    render(
      <ImageCard
        media={photo()}
        title="Cabin"
        onPress={jest.fn()}
        accessibilityLabel="Open the cabin"
      />,
    );
    expect(screen.getByRole("button", { name: "Open the cabin" })).toBeTruthy();
  });

  it("keys a string source too, so a new one clears a failure", () => {
    const image = (uri: string) => (
      <Image testID="photo" source={uri as never} alt="A cabin" />
    );
    const { rerender } = render(
      <ImageCard media={image("https://example.com/a.jpg")} title="Cabin" />,
    );

    fireEvent(screen.getByTestId("photo"), "error");
    expect(screen.queryByTestId("photo")).toBeNull();
    rerender(
      <ImageCard media={image("https://example.com/b.jpg")} title="Cabin" />,
    );
    expect(screen.getByTestId("photo")).toBeTruthy();
  });

  it("does not raise when the device cannot open the address", async () => {
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("no app"));
    render(
      <ImageCard media={photo()} title="Cabin" href="mailto:a@example.com" />,
    );
    fireEvent.press(screen.getByRole("link", { name: "Cabin" }));
    await Promise.resolve();
  });
});

describe("ImageCard (native): a meta given as text", () => {
  it("is drawn in the card's text color of the scheme and the body type", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <ImageCard media={photo()} title="Cabin" meta="$240" />
        </BlockSchemeProvider>,
      );
      const meta = StyleSheet.flatten(screen.getByText("$240").props.style);
      const title = StyleSheet.flatten(screen.getByText("Cabin").props.style);

      // the on-surface color, the one the card's own title is drawn in
      expect(meta.color).toBeTruthy();
      expect(meta.color).toBe(title.color);
      expect(meta).toMatchObject({ fontSize: 16, lineHeight: 24 });
      unmount();

      return meta.color;
    });

    expect(colors).toEqual(["#1b1b1b", "#e2e2e2"]);
  });

  it("sets no percentage height on its own views, which a ScrollView would grow without end", () => {
    // A percentage height inside a ScrollView is measured against the scroll content, which the card is part
    // of: each layout made the content taller, so the scroll range grew as the screen was scrolled.
    render(<ImageCard media={photo()} title="Lakeside cabin" meta="$240" />);
    const percent: string[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) {
        node.forEach(walk);
      } else if (node !== null && typeof node === "object" && "type" in node) {
        const { type, props, children } = node as {
          type: string;
          props: { style?: unknown };
          children: unknown;
        };
        const { height } = (StyleSheet.flatten(props.style as never) ?? {}) as {
          height?: unknown;
        };
        if (typeof height === "string" && height.endsWith("%")) {
          percent.push(type);
        }
        walk(children);
      }
    };
    walk(screen.toJSON());

    // only the image, which fills a box of a fixed aspect ratio
    expect(percent).toEqual(["Image"]);
  });
});
