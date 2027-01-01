import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { Badge } from "./badge.native";

describe("Badge (native)", () => {
  it("renders its content", () => {
    render(<Badge>New</Badge>);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("styles the root for its variant and size, then the style it is given", () => {
    render(
      <Badge variant="success" size="sm" style={{ opacity: 0.5 }}>
        Paid
      </Badge>,
    );
    const style = StyleSheet.flatten(screen.getByText("Paid").props.style);

    expect(style).toMatchObject({ fontSize: 12, opacity: 0.5 });
    expect(style.backgroundColor).toBeTruthy();
  });

  it("is as wide as its content in a column, as the inline element is on the web", () => {
    render(<Badge>New</Badge>);
    expect(
      StyleSheet.flatten(screen.getByText("New").props.style).alignSelf,
    ).toBe("flex-start");
  });
});
