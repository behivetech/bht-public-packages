import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { render, screen } from "@testing-library/react-native";
import { Dimensions, ScrollView, StyleSheet, Text } from "react-native";
import { SidebarLayout } from "./sidebar-layout.native";

const renderLayout = () =>
  render(
    <SidebarLayout
      testID="layout"
      sidebar={<Text>Sidebar</Text>}
      topbar={<Text>Topbar</Text>}
    >
      <Text>Content</Text>
    </SidebarLayout>,
  );

describe("SidebarLayout (native)", () => {
  it("renders the sidebar, the topbar and the content", () => {
    renderLayout();

    expect(screen.getByText("Sidebar")).toBeTruthy();
    expect(screen.getByText("Topbar")).toBeTruthy();
    expect(screen.getByText("Content")).toBeTruthy();
  });

  it("lays the sidebar beside the main column from sm, and stacks it under the topbar, full width, on a phone", () => {
    const window = jest.spyOn(Dimensions, "get");
    const layout = (width: number) => {
      window.mockReturnValue({ width, height: 844, scale: 3, fontScale: 1 });
      const { unmount } = renderLayout();
      const root = StyleSheet.flatten(screen.getByTestId("layout").props.style);
      // the column the sidebar is drawn in: the first view around it
      let column = screen.getByText("Sidebar").parent;

      while (column && typeof column.type !== "string") {
        column = column.parent;
      }
      const side = StyleSheet.flatten(column?.props.style);

      unmount();

      return { direction: root.flexDirection, sideWidth: side.width };
    };

    expect(layout(800)).toEqual({ direction: "row", sideWidth: 220 });
    expect(layout(390)).toEqual({ direction: "column", sideWidth: "100%" });
    window.mockRestore();
  });

  it("draws the topbar first, then the sidebar, then the content, on a 390 dp phone", () => {
    const window = jest.spyOn(Dimensions, "get");

    try {
      window.mockReturnValue({
        width: 390,
        height: 844,
        scale: 3,
        fontScale: 1,
      });
      renderLayout();
      const texts = screen
        .UNSAFE_getAllByType(Text)
        .map((node) => node.props.children);

      expect(texts).toEqual(["Topbar", "Sidebar", "Content"]);
    } finally {
      window.mockRestore();
    }
  });

  it("draws the content in a scrolling main region", () => {
    renderLayout();
    const main = screen.UNSAFE_getAllByProps({ role: "main" })[0];

    expect(main).toBeTruthy();
    expect(screen.UNSAFE_getAllByType(ScrollView)).toHaveLength(1);
  });
});

describe("SidebarLayout (native): text given straight to the content", () => {
  it("is drawn in the content area's color of the scheme and the body type", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <SidebarLayout
            sidebar={<Text>Sidebar</Text>}
            topbar={<Text>Topbar</Text>}
          >
            Nothing here yet
          </SidebarLayout>
        </BlockSchemeProvider>,
      );
      const style = StyleSheet.flatten(
        screen.getByText("Nothing here yet").props.style,
      );

      expect(style).toMatchObject({ fontSize: 16, lineHeight: 24 });
      unmount();

      return style.color;
    });

    expect(colors[0]).toBe("#1b1b1b");
    expect(colors[1]).toBeTruthy();
    expect(colors[1]).not.toBe(colors[0]);
  });

  it("draws a sidebar and a topbar given as text in a Text of the scheme's color", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <SidebarLayout sidebar="Menu" topbar="Bookings">
            <Text>Content</Text>
          </SidebarLayout>
        </BlockSchemeProvider>,
      );
      const side = screen.getByText("Menu");
      const top = screen.getByText("Bookings");

      expect(side.type).toBe("Text");
      expect(top.type).toBe("Text");
      expect(StyleSheet.flatten(top.props.style).color).toBe(
        StyleSheet.flatten(side.props.style).color,
      );
      const { color } = StyleSheet.flatten(side.props.style);
      unmount();

      return color;
    });

    expect(colors[0]).toBeTruthy();
    expect(colors[1]).not.toBe(colors[0]);
  });
});
