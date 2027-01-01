import { BlockSchemeProvider } from "@behivetech/blocks.core/native";
import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { Page } from "./page.native";

describe("Page (native)", () => {
  it("renders its children in a view that fills the screen", () => {
    render(
      <Page testID="page">
        <Text>Body</Text>
      </Page>,
    );

    expect(screen.getByText("Body")).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByTestId("page").props.style)).toEqual(
      expect.objectContaining({ width: "100%", flex: 1 }),
    );
  });

  it("appends the caller's style after the block's own", () => {
    render(<Page testID="page" style={{ paddingTop: 44 }} />);

    expect(StyleSheet.flatten(screen.getByTestId("page").props.style)).toEqual(
      expect.objectContaining({ flex: 1, paddingTop: 44 }),
    );
  });
});

describe("Page (native): text given straight to the page", () => {
  it("is drawn in the on-background color of the scheme and the body type", () => {
    const colors = (["light", "dark"] as const).map((scheme) => {
      const { unmount } = render(
        <BlockSchemeProvider scheme={scheme}>
          <Page>
            {"Welcome, "}
            {"Ada"}
          </Page>
        </BlockSchemeProvider>,
      );
      const style = StyleSheet.flatten(
        screen.getByText("Welcome, Ada").props.style,
      );

      expect(style).toMatchObject({ fontSize: 16, lineHeight: 24 });
      unmount();

      return style.color;
    });

    expect(colors[0]).toBe("#1b1b1b");
    expect(colors[1]).toBeTruthy();
    expect(colors[1]).not.toBe(colors[0]);
  });
});
