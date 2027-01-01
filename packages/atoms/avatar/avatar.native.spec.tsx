import { fireEvent, render, screen } from "@testing-library/react-native";
import { Image, StyleSheet, Text } from "react-native";
import { Avatar, getInitials } from "./avatar.native";

describe("Avatar (native)", () => {
  it("shows the initials of the name in a Text", () => {
    render(<Avatar name="Ada Lovelace" alt="Ada Lovelace" />);
    expect(screen.getByText("AL").type).toBe("Text");
    expect(getInitials("Ada Lovelace")).toBe("AL");
  });

  it("is hidden from assistive technology without alt", () => {
    render(<Avatar testID="avatar" name="Ada Lovelace" />);
    const avatar = screen.getByTestId("avatar", {
      includeHiddenElements: true,
    });

    expect(avatar.props.accessibilityElementsHidden).toBe(true);
    expect(avatar.props.importantForAccessibility).toBe("no-hide-descendants");
  });

  it("is an image with an accessible name when alt is given", () => {
    render(<Avatar name="Ada Lovelace" alt="Ada Lovelace" />);
    expect(screen.getByRole("img", { name: "Ada Lovelace" })).toBeTruthy();
  });

  it("sizes and shapes the root from its variants", () => {
    render(<Avatar testID="avatar" size="lg" shape="square" name="Ada" />);
    const style = StyleSheet.flatten(
      screen.getByTestId("avatar", { includeHiddenElements: true }).props.style,
    );

    expect(style).toMatchObject({ width: 56, height: 56 });
    expect(style.borderTopLeftRadius).toBeLessThan(100);
  });

  it("shows the picture, then the initials when it fails to load", () => {
    render(<Avatar name="Ada" alt="Ada" src="https://example.com/ada.png" />);
    const image = screen.UNSAFE_getByType(Image);

    expect(image.props.source).toEqual({ uri: "https://example.com/ada.png" });
    fireEvent(image, "error");
    expect(screen.UNSAFE_queryByType(Image)).toBeNull();
    expect(screen.getByText("A")).toBeTruthy();
  });

  it("renders a fallback node, a number or an interpolated string inside Text", () => {
    const count = 3;

    render(
      <>
        <Avatar alt="One" fallback={<Text>icon</Text>} />
        <Avatar alt="Two" fallback={`+${count}`} />
      </>,
    );
    expect(screen.getByText("icon")).toBeTruthy();
    expect(screen.getByText("+3").type).toBe("Text");
  });
});
