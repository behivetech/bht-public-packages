import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { type ReactNode } from "react";
import { StyleSheet, Text, type TextStyle, type ViewStyle } from "react-native";
import { Card } from "./card.native";

/** The flat style of a rendered element; empty for an element with no style. */
const styleOf = (element: { props: { style?: unknown } }) =>
  (StyleSheet.flatten(element.props.style as TextStyle) ?? {}) as TextStyle &
    ViewStyle;

/** The body: the first child of a card with no header, the second of one with a header. */
const partsOf = (testID: string) => {
  const parts = screen.getByTestId(testID).children as unknown as Array<{
    props: { style?: unknown };
  }>;

  return {
    header: parts.length > 1 ? parts[0] : undefined,
    body: parts[parts.length - 1] as { props: { style?: unknown } },
  };
};

const inScheme = (scheme: "light" | "dark", children: ReactNode) => (
  <BlockSchemeProvider scheme={scheme}>{children}</BlockSchemeProvider>
);

describe("Card (native)", () => {
  it("renders its body and a header with a title", () => {
    render(
      <Card title="Profile">
        <Text>Body</Text>
      </Card>,
    );
    expect(screen.getByText("Body")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Profile" })).toBeTruthy();
  });

  it("renders no header without an icon, a title or an action", () => {
    render(
      <Card>
        <Text>Body</Text>
      </Card>,
    );
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("pads the body for its padding", () => {
    render(
      <Card padding="md" testID="card">
        <Text>Body</Text>
      </Card>,
    );

    expect(styleOf(partsOf("card").body)).toMatchObject({ paddingTop: 20 });
  });

  it("takes a press on a header that has no action, and not on one that has", () => {
    const onSelect = jest.fn();

    render(
      <>
        <Card title="Whole card" onSelect={onSelect}>
          <Text>Pick</Text>
        </Card>
        <Card
          title="Own control"
          action={<Text>Menu</Text>}
          onSelect={onSelect}
        >
          <Text>Pick</Text>
        </Card>
      </>,
    );
    fireEvent.press(screen.getByText("Whole card"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    // nothing around the second title takes a press: its header is a plain view
    let node = screen.getByText("Own control").parent;
    let pressable = false;

    while (node) {
      pressable = pressable || typeof node.props?.onPress === "function";
      node = node.parent;
    }
    expect(pressable).toBe(false);
  });

  it("fills the body of a toggle tile that is on, and not one that is off", () => {
    render(
      <>
        <Card onSelect={jest.fn()} pressed>
          <Text>On</Text>
        </Card>
        <Card onSelect={jest.fn()} pressed={false}>
          <Text>Off</Text>
        </Card>
      </>,
    );
    const [on, off] = screen.getAllByRole("button");
    const fill = (node: typeof on) =>
      StyleSheet.flatten(node?.props.style).backgroundColor;

    expect(fill(on)).toBeDefined();
    expect(fill(off)).toBeUndefined();
  });

  it("makes the body a button with onSelect, announced as selected when pressed", () => {
    const onSelect = jest.fn();

    render(
      <Card onSelect={onSelect} pressed>
        <Text>Pick</Text>
      </Card>,
    );
    const body = screen.getByRole("button");

    expect(body.props.accessibilityState).toMatchObject({ selected: true });
    fireEvent.press(body);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  describe("text given straight to the body", () => {
    it("is drawn in the card's text color and the body type, in the light and the dark scheme", () => {
      const colors = (["light", "dark"] as const).map((scheme) => {
        const { unmount } = render(
          inScheme(
            scheme,
            <Card testID="card" title="Profile">
              Body text
            </Card>,
          ),
        );
        const text = styleOf(screen.getByText("Body text"));
        const title = styleOf(screen.getByRole("heading"));

        // the on-surface color of the scheme: the one the card's own title is drawn in
        expect(text.color).toBeTruthy();
        expect(text.color).toBe(title.color);
        expect(text).toMatchObject({ fontSize: 16, lineHeight: 24 });
        unmount();

        return text.color;
      });

      expect(colors[0]).toBe("#1b1b1b");
      expect(colors[1]).toBe("#e2e2e2");
    });

    it("draws an icon given as text in a Text with the card's color, and an element as it is", () => {
      const { unmount } = render(<Card icon="🧩" title="Block" />);
      const icon = screen.getByText("🧩");

      expect(icon.type).toBe("Text");
      expect(styleOf(icon).color).toBe("#1b1b1b");
      unmount();
      render(<Card icon={<Text>Own icon</Text>} title="Block" />);
      expect(styleOf(screen.getByText("Own icon")).color).toBeUndefined();
    });

    it("centers the text of a tile, as the web does", () => {
      render(<Card onSelect={jest.fn()}>Pick me</Card>);
      expect(styleOf(screen.getByText("Pick me")).textAlign).toBe("center");
    });
  });

  describe("the header's left and right padding", () => {
    it.each([
      ["sm", 12],
      ["md", 20],
      ["lg", 32],
    ] as const)(
      "is the body's with padding %s, so the title lines up with the content",
      (padding, expected) => {
        render(
          <Card testID="card" title="Profile" padding={padding}>
            <Text>Body</Text>
          </Card>,
        );
        const { header, body } = partsOf("card");
        const headerStyle = styleOf(header as { props: { style?: unknown } });
        const bodyStyle = styleOf(body);

        expect(headerStyle.paddingLeft).toBe(expected);
        expect(headerStyle.paddingRight).toBe(expected);
        expect(headerStyle.paddingLeft).toBe(bodyStyle.paddingLeft);
        expect(headerStyle.paddingRight).toBe(bodyStyle.paddingRight);
        // the header keeps its own top and bottom padding
        expect(headerStyle.paddingTop).toBe(16);
      },
    );

    it("stays 24 dp when the card pads nothing", () => {
      render(
        <Card testID="card" title="Profile">
          <Text>Body</Text>
        </Card>,
      );
      const { header } = partsOf("card");

      expect(styleOf(header as { props: { style?: unknown } })).toMatchObject({
        paddingLeft: 24,
        paddingRight: 24,
      });
    });
  });
});
