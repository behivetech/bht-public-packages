import { fireEvent, render, screen } from "@testing-library/react-native";
import {
  Modal as NativeModal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { DropdownMenu } from "./dropdown-menu.native";

const trigger = (
  <Pressable role="button">
    <Text>Menu</Text>
  </Pressable>
);
const ITEMS = [
  { id: "rename", label: "Rename" },
  { id: "delete", label: "Delete", disabled: true },
];

describe("DropdownMenu (native)", () => {
  it("opens from its trigger and lists the items as menu items", () => {
    render(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
    );
    expect(screen.queryByRole("menuitem")).toBeNull();
    fireEvent.press(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Delete" })).toBeTruthy();
  });

  it("tells the trigger's own onPress first, and announces that the menu is open", () => {
    const onPress = jest.fn();

    render(
      <DropdownMenu
        trigger={
          <Pressable role="button" onPress={onPress}>
            <Text>Menu</Text>
          </Pressable>
        }
        items={ITEMS}
        onSelect={jest.fn()}
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Menu" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "Menu" }).props.accessibilityState,
    ).toMatchObject({ expanded: true });
  });

  it("is exactly one button, whatever the trigger is", () => {
    render(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={jest.fn()} />,
    );
    expect(screen.getAllByRole("button", { name: "Menu" })).toHaveLength(1);
  });

  it("does not open from a disabled trigger, and announces it disabled", () => {
    const onOpenChange = jest.fn();
    const onPress = jest.fn();

    render(
      <DropdownMenu
        trigger={
          <Pressable role="button" disabled onPress={onPress}>
            <Text>Menu</Text>
          </Pressable>
        }
        items={ITEMS}
        onSelect={jest.fn()}
        onOpenChange={onOpenChange}
      />,
    );
    const button = screen.getByRole("button", { name: "Menu" });

    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("wraps a trigger that is not an element in a button", () => {
    render(<DropdownMenu trigger="More" items={ITEMS} onSelect={jest.fn()} />);
    fireEvent.press(screen.getByRole("button"));
    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeTruthy();
  });

  it("selects an item, tells onSelect its id and closes", () => {
    const onSelect = jest.fn();
    const onOpenChange = jest.fn();

    render(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={onSelect}
        onOpenChange={onOpenChange}
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Menu" }));
    fireEvent.press(screen.getByRole("menuitem", { name: "Rename" }));
    expect(onSelect).toHaveBeenCalledWith("rename");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("announces a disabled item and does not select it", () => {
    const onSelect = jest.fn();

    render(
      <DropdownMenu trigger={trigger} items={ITEMS} onSelect={onSelect} />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Menu" }));
    const item = screen.getByRole("menuitem", { name: "Delete" });

    expect(item.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(item);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("closes from a press on the backdrop and from the Android back button", () => {
    const onOpenChange = jest.fn();

    render(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={jest.fn()}
        onOpenChange={onOpenChange}
        open
      />,
    );
    // the backdrop is hidden from assistive technology, so only the tree finds it
    fireEvent.press(
      screen.UNSAFE_getAllByProps({ importantForAccessibility: "no" })[0],
    );
    screen.UNSAFE_getByType(NativeModal).props.onRequestClose();
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("follows `open` when it is controlled", () => {
    const { rerender } = render(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={jest.fn()}
        open
      />,
    );

    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeTruthy();
    rerender(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={jest.fn()}
        open={false}
      />,
    );
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("shows a heading that names the menu", () => {
    render(
      <DropdownMenu
        trigger={trigger}
        items={ITEMS}
        onSelect={jest.fn()}
        heading="Switch organization"
        open
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Switch organization" }),
    ).toBeTruthy();
    expect(
      screen.getByLabelText("Switch organization", { exact: true }),
    ).toBeTruthy();
  });

  it("makes the choices radios that say which is checked, and the other items actions after them", () => {
    render(
      <DropdownMenu
        trigger={trigger}
        items={[
          { id: "a", label: "Alpha", checked: true },
          { id: "b", label: "Beta", checked: false },
          { id: "sign-out", label: "Sign out" },
        ]}
        onSelect={jest.fn()}
        open
      />,
    );
    expect(
      screen.getByRole("radio", { name: "Alpha" }).props.accessibilityState,
    ).toMatchObject({ checked: true });
    expect(
      screen.getByRole("radio", { name: "Beta" }).props.accessibilityState,
    ).toMatchObject({ checked: false });
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeTruthy();
  });

  it("opens from an element that takes no onPress, such as a View", () => {
    render(
      <DropdownMenu
        trigger={
          <View>
            <Text>Account</Text>
          </View>
        }
        items={ITEMS}
        onSelect={jest.fn()}
      />,
    );
    fireEvent.press(screen.getByRole("button", { name: "Account" }));
    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeTruthy();
  });

  it("takes the trigger's accessibilityLabel for its button", () => {
    render(
      <DropdownMenu
        trigger={
          <View accessibilityLabel="Account menu">
            <Text>AL</Text>
          </View>
        }
        items={ITEMS}
        onSelect={jest.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Account menu" })).toBeTruthy();
  });

  it("scrolls the rows, so a long list can be reached", () => {
    render(
      <DropdownMenu
        trigger={trigger}
        items={Array.from({ length: 30 }, (_, index) => ({
          id: `row-${index}`,
          label: `Row ${index}`,
        }))}
        onSelect={jest.fn()}
        open
      />,
    );
    expect(screen.UNSAFE_getByType(ScrollView)).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Row 29" })).toBeTruthy();
  });

  it("hides an item's icon from accessibility", () => {
    render(
      <DropdownMenu
        trigger={trigger}
        items={[{ id: "a", label: "Alpha", icon: <Text>*</Text> }]}
        onSelect={jest.fn()}
        open
      />,
    );
    expect(
      screen.getByText("*", { includeHiddenElements: true }).parent?.parent
        ?.props.accessibilityElementsHidden,
    ).toBe(true);
  });

  it("draws an icon given as text in a Text, hidden from accessibility, and the row keeps its name", () => {
    render(
      <DropdownMenu
        trigger={trigger}
        items={[{ id: "a", label: "Alpha", icon: "★" }]}
        onSelect={jest.fn()}
        open
      />,
    );
    const icon = screen.getByText("★", { includeHiddenElements: true });

    expect(icon.type).toBe("Text");
    expect(icon.props.accessibilityElementsHidden).toBe(true);
    expect(screen.getByRole("menuitem", { name: "Alpha" })).toBeTruthy();
  });
});
