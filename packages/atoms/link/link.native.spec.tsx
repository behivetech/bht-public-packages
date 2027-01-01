import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking, StyleSheet } from "react-native";
import { Link } from "./link.native";

describe("Link (native)", () => {
  let openURL: jest.SpyInstance;

  beforeEach(() => {
    openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    openURL.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders text with the link role", () => {
    render(<Link href="/notes">Notes</Link>);
    const link = screen.getByRole("link", { name: "Notes" });

    expect(link.type).toBe("Text");
  });

  it("calls onPress and opens nothing for an internal link", () => {
    const onPress = jest.fn();

    render(
      <Link href="/notes" onPress={onPress}>
        Notes
      </Link>,
    );
    fireEvent.press(screen.getByRole("link"));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(openURL).not.toHaveBeenCalled();
  });

  it("opens an external link with Linking, after onPress", () => {
    const calls: string[] = [];
    const onPress = jest.fn(() => calls.push("press"));

    openURL.mockImplementation(() => {
      calls.push("open");
      return Promise.resolve(true);
    });
    render(
      <Link href="https://example.com" external onPress={onPress}>
        Acme
      </Link>,
    );
    fireEvent.press(screen.getByRole("link"));
    expect(openURL).toHaveBeenCalledWith("https://example.com");
    expect(calls).toEqual(["press", "open"]);
  });

  it("ignores a Linking failure", async () => {
    openURL.mockRejectedValue(new Error("no handler"));
    render(
      <Link href="mailto:a@example.com" external>
        Mail
      </Link>,
    );
    fireEvent.press(screen.getByRole("link"));
    await Promise.resolve();
    expect(openURL).toHaveBeenCalledTimes(1);
  });

  it("marks an external link, hides the mark and reads the label as the hint", () => {
    render(
      <Link href="https://example.com" external externalLabel="(opens)">
        Acme
      </Link>,
    );
    expect(screen.getByRole("link").props.accessibilityHint).toBe("(opens)");
    expect(
      screen.getByText("↗", { exact: false, includeHiddenElements: true }).props
        .accessibilityElementsHidden,
    ).toBe(true);
  });

  it("names an external link by its text, without the hidden mark", () => {
    render(
      <Link href="https://example.com" external>
        Acme
      </Link>,
    );
    expect(screen.getByRole("link", { name: "Acme" })).toBeTruthy();
  });

  it("opens an href with a URL scheme without external, and gives no hint", () => {
    render(
      <>
        <Link href="mailto:a@example.com" externalLabel="(opens)">
          Mail
        </Link>
        <Link href="tel:5550100">Call</Link>
        <Link href="/notes">Notes</Link>
      </>,
    );
    fireEvent.press(screen.getByRole("link", { name: "Mail" }));
    fireEvent.press(screen.getByRole("link", { name: "Call" }));
    fireEvent.press(screen.getByRole("link", { name: "Notes" }));
    expect(openURL.mock.calls).toEqual([
      ["mailto:a@example.com"],
      ["tel:5550100"],
    ]);
    expect(
      screen.getByRole("link", { name: "Mail" }).props.accessibilityHint,
    ).toBeUndefined();
  });

  it("names an external link with a number child by it, without the mark", () => {
    render(
      <Link href="https://example.com" external>
        {42}
      </Link>,
    );
    expect(screen.getByRole("link", { name: "42" })).toBeTruthy();
  });

  it("lets the caller's accessibilityLabel and hint win", () => {
    render(
      <Link
        href="https://example.com"
        external
        externalLabel="(opens)"
        accessibilityHint="Opens the site"
        accessibilityLabel="Acme site"
      >
        Acme
      </Link>,
    );
    const link = screen.getByRole("link", { name: "Acme site" });

    expect(link.props.accessibilityHint).toBe("Opens the site");
  });

  it("underlines inline and not standalone links", () => {
    render(
      <>
        <Link href="/a" testID="inline">
          A
        </Link>
        <Link href="/b" variant="standalone" testID="standalone">
          B
        </Link>
      </>,
    );
    const inline = StyleSheet.flatten(screen.getByTestId("inline").props.style);
    const standalone = StyleSheet.flatten(
      screen.getByTestId("standalone").props.style,
    );

    expect(inline.textDecorationLine).toBe("underline");
    expect(standalone.textDecorationLine).toBe("none");
  });
});

describe("Link (native): a bare link", () => {
  // The web's bare link inherits its color; native has none to inherit and drew it black, unreadable on a dark surface.
  it("takes a color that reads in each scheme, which a style replaces", () => {
    const colorIn = (scheme: "light" | "dark", style?: { color: string }) => {
      const view = render(
        <BlockSchemeProvider scheme={scheme}>
          <Link href="/row" variant="bare" testID="bare" style={style}>
            A whole row
          </Link>
        </BlockSchemeProvider>,
      );
      const { color } = StyleSheet.flatten(
        screen.getByTestId("bare").props.style,
      );

      view.unmount();

      return color;
    };
    const light = colorIn("light");
    const dark = colorIn("dark");

    expect(typeof light).toBe("string");
    expect(typeof dark).toBe("string");
    expect(light).not.toBe(dark);
    expect(colorIn("dark", { color: "#123456" })).toBe("#123456");
  });
});

describe("Link (native): the press target", () => {
  it("makes a standalone link 44 dp tall with room of its own, and leaves a link in a sentence as its text", () => {
    render(
      <>
        <Link href="/a" testID="inline">
          A
        </Link>
        <Link href="/b" variant="standalone" testID="standalone">
          B
        </Link>
      </>,
    );
    const inline = StyleSheet.flatten(screen.getByTestId("inline").props.style);
    const standalone = StyleSheet.flatten(
      screen.getByTestId("standalone").props.style,
    );

    // one 20 dp line and 12 dp above and below: a real size, since `Text` has no `hitSlop` prop
    expect(standalone).toMatchObject({
      minHeight: 44,
      paddingTop: 12,
      paddingBottom: 12,
      lineHeight: 20,
    });
    expect(inline.minHeight).toBeUndefined();
    expect(inline.paddingTop).toBeUndefined();
  });
});
