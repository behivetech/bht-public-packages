import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { Price } from "./price.native";

describe("Price (native)", () => {
  it("formats cents as US dollars in a Text", () => {
    render(<Price amountCents={123456} />);
    expect(screen.getByText("$1,234.56").type).toBe("Text");
  });

  it("formats for a locale and keeps every cent of a large amount", () => {
    render(<Price amountCents={900719925474099} locale="en-US" />);
    expect(screen.getByText("$9,007,199,254,740.99")).toBeTruthy();
  });

  it("renders nothing for an amount that is not a number", () => {
    render(<Price amountCents={Number.NaN} testID="price" />);
    expect(screen.queryByTestId("price")).toBeNull();
  });

  it("sizes the text by its variant, then the style it is given", () => {
    render(<Price amountCents={500} size="lg" style={{ opacity: 0.5 }} />);
    const style = StyleSheet.flatten(screen.getByText("$5.00").props.style);

    expect(style).toMatchObject({ fontSize: 24, opacity: 0.5 });
  });

  it("is as wide as its content in a column, as the inline element is on the web", () => {
    render(<Price amountCents={500} />);
    expect(
      StyleSheet.flatten(screen.getByText("$5.00").props.style).alignSelf,
    ).toBe("flex-start");
  });
});
