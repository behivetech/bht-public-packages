import { render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { EmptyState } from "./empty-state.native";

describe("EmptyState (native)", () => {
  it("renders the description, the icon and the action", () => {
    render(
      <EmptyState description="Nothing here yet" icon="*">
        <Text>Add one</Text>
      </EmptyState>,
    );
    expect(screen.getByText("Nothing here yet")).toBeTruthy();
    expect(screen.getByText("*")).toBeTruthy();
    expect(screen.getByText("Add one")).toBeTruthy();
  });

  it("wraps a number icon and a text action in Text", () => {
    render(
      <EmptyState description="Empty" icon={0}>
        Add one
      </EmptyState>,
    );
    expect(screen.getByText("0").type).toBe("Text");
    expect(screen.getByText("Add one").type).toBe("Text");
  });

  it("renders neither icon nor action when none is given", () => {
    render(<EmptyState description="Empty" />);
    expect(screen.queryByText("*")).toBeNull();
  });

  it("centers a column, then applies the style it is given", () => {
    render(
      <EmptyState testID="root" description="Empty" style={{ opacity: 0.5 }} />,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId("root").props.style),
    ).toMatchObject({
      flexDirection: "column",
      alignItems: "center",
      opacity: 0.5,
    });
  });
});

describe("EmptyState (native): an icon given as text", () => {
  // The icon's Text took the root's line height, half its font size, and the glyph was cut off at the top.
  it("draws the character on a line as tall as the glyph", () => {
    render(<EmptyState icon="!" description="No results" />);
    const icon = StyleSheet.flatten(screen.getByText("!").props.style);

    expect(icon.fontSize).toBe(40);
    expect(icon.lineHeight).toBe(icon.fontSize);
  });
});

describe("EmptyState (native): text in a list or a fragment", () => {
  it("wraps an icon and an action that hold text in a Text with the block's color", () => {
    render(
      <EmptyState testID="empty" icon={<>{"0"}</>} description="No orders yet">
        {"Orders appear "}
        {"here"}
      </EmptyState>,
    );
    const root = StyleSheet.flatten(screen.getByTestId("empty").props.style);

    expect(screen.getByText("0").type).toBe("Text");
    expect(screen.getByText("Orders appear here").type).toBe("Text");
    expect(
      StyleSheet.flatten(screen.getByText("Orders appear here").props.style)
        .color,
    ).toBe(root.color);
  });
});
