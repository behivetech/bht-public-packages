import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
import { NavItem } from "./nav-item.native";

/** An icon stand-in: an element that takes a `color` prop, as an icon made with `createIcon` does. */
const Probe = ({ color }: { color?: string }) => (
  <Text testID="probe">{color ?? "none"}</Text>
);

describe("NavItem (native)", () => {
  it("is a link named by its text, and calls onPress", () => {
    const onPress = jest.fn();

    render(<NavItem onPress={onPress}>Pages</NavItem>);
    fireEvent.press(screen.getByRole("link", { name: "Pages" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("announces the active item as selected", () => {
    render(
      <>
        <NavItem active>Pages</NavItem>
        <NavItem>Posts</NavItem>
      </>,
    );

    expect(
      screen.getByRole("link", { name: "Pages", selected: true }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Posts", selected: false }),
    ).toBeTruthy();
  });

  it("gives the active item its own look", () => {
    render(<NavItem active>Pages</NavItem>);
    const style = StyleSheet.flatten(
      screen.getByRole("link", { name: "Pages" }).props.style,
    );

    expect(style.backgroundColor).toBeDefined();
  });

  it("draws an icon given as text in a Text, and an element as it is", () => {
    render(
      <>
        <NavItem icon="*">Pages</NavItem>
        <NavItem icon={<Text>Icon</Text>}>Posts</NavItem>
      </>,
    );

    expect(screen.getByText("*")).toBeTruthy();
    expect(screen.getByText("Icon")).toBeTruthy();
  });

  it("lets the caller's accessibilityLabel win over the text", () => {
    render(<NavItem accessibilityLabel="Go to pages">Pages</NavItem>);

    expect(screen.getByRole("link", { name: "Go to pages" })).toBeTruthy();
  });

  it("does not press while disabled", () => {
    const onPress = jest.fn();

    render(
      <NavItem disabled onPress={onPress}>
        Pages
      </NavItem>,
    );
    fireEvent.press(screen.getByText("Pages"));

    expect(onPress).not.toHaveBeenCalled();
  });

  it("dims a disabled item and says it is disabled, and leaves an enabled one as it is", () => {
    render(
      <>
        <NavItem disabled testID="off">
          Unavailable
        </NavItem>
        <NavItem testID="on">Pages</NavItem>
      </>,
    );
    const off = screen.getByTestId("off");

    expect(StyleSheet.flatten(off.props.style).opacity).toBe(0.45);
    expect(off.props.accessibilityState).toMatchObject({ disabled: true });
    expect(
      StyleSheet.flatten(screen.getByTestId("on").props.style).opacity,
    ).toBeUndefined();
  });

  it("gives an icon element the item's text color, which follows active, unless the icon sets its own", () => {
    const colorOf = (active: boolean, own?: string) => {
      const view = render(
        <NavItem active={active} icon={<Probe color={own} />}>
          Pages
        </NavItem>,
      );
      const drawn = screen.getByTestId("probe").props.children as string;
      const label = StyleSheet.flatten(screen.getByText("Pages").props.style)
        .color as string;

      view.unmount();

      return { drawn, label };
    };
    const idle = colorOf(false);
    const active = colorOf(true);

    expect(idle.drawn).toBe(idle.label);
    expect(active.drawn).toBe(active.label);
    expect(active.drawn).not.toBe(idle.drawn);
    expect(colorOf(false, "#123456").drawn).toBe("#123456");
  });

  it("keeps the caller's focus handler and hit area beside the block's", () => {
    const onFocus = jest.fn();

    render(
      <NavItem onFocus={onFocus} hitSlop={10}>
        Pages
      </NavItem>,
    );
    const link = screen.getByRole("link", { name: "Pages" });

    fireEvent(link, "focus");
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(link.props.hitSlop).toBe(10);
  });

  it("keeps selected when the caller sets its own accessibility state", () => {
    render(
      <NavItem active accessibilityState={{ busy: true }}>
        Pages
      </NavItem>,
    );

    expect(
      screen.getByRole("link", { name: "Pages", selected: true, busy: true }),
    ).toBeTruthy();
  });
});

describe("NavItem (native): the role and the press target", () => {
  it("takes the link role from its block, and the role the caller gives in its place", () => {
    render(
      <>
        <NavItem testID="link">Pages</NavItem>
        <NavItem testID="tab" role="tab">
          Posts
        </NavItem>
      </>,
    );
    expect(screen.getByTestId("link").props.role).toBe("link");
    expect(screen.getByTestId("tab").props.role).toBe("tab");
  });

  it("is 36 dp drawn and 44 dp reached", () => {
    render(<NavItem testID="link">Pages</NavItem>);
    const item = screen.getByTestId("link");
    const style = StyleSheet.flatten(item.props.style);

    expect(style.minHeight).toBe(36);
    expect(item.props.hitSlop).toBe(4);
    expect(style.minHeight + 2 * item.props.hitSlop).toBeGreaterThanOrEqual(44);
  });
});
