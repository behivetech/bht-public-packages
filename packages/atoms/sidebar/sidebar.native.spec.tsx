import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { Sidebar } from "./sidebar.native";

describe("Sidebar (native)", () => {
  it("renders its content in a column", () => {
    render(
      <Sidebar testID="side">
        <Text>Nav</Text>
      </Sidebar>,
    );
    expect(screen.getByText("Nav")).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByTestId("side").props.style),
    ).toMatchObject({ display: "flex", flexDirection: "column" });
  });

  it("appends the style it is given", () => {
    render(<Sidebar testID="side" style={{ width: 240 }} />);
    expect(
      StyleSheet.flatten(screen.getByTestId("side").props.style),
    ).toMatchObject({ width: 240 });
  });
});

describe("Sidebar (native): text given straight to the sidebar", () => {
  it("is drawn in the sidebar's own color of the scheme and the body type", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <Sidebar testID="side">Menu</Sidebar>
        </BlockSchemeProvider>,
      );
      const style = StyleSheet.flatten(screen.getByText("Menu").props.style);

      expect(style).toMatchObject({ fontSize: 16, lineHeight: 24 });
      // the color the sidebar's block gives its text (on-surface-variant)
      expect(style.color).toBe(
        StyleSheet.flatten(screen.getByTestId("side").props.style).color,
      );
      unmount();

      return style.color;
    });

    expect(colors[0]).toBe("#474747");
    expect(colors[1]).toBeTruthy();
    expect(colors[1]).not.toBe(colors[0]);
  });
});
