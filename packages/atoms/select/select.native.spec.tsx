import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Modal as NativeModal, StyleSheet, Text } from "react-native";
import { Select } from "./select.native";

const OPTIONS = [
  { label: "One", value: "1" },
  { label: "Two", value: "2" },
  { label: "Three", value: "3", disabled: true },
];

describe("Select (native)", () => {
  it("is a combobox that shows the placeholder until a value is chosen", () => {
    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        placeholder="Pick one"
      />,
    );
    const trigger = screen.getByRole("combobox");

    expect(trigger.props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.getByText("Pick one")).toBeTruthy();
  });

  it("shows the label of the chosen option", () => {
    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        defaultValue="2"
        placeholder="Pick one"
      />,
    );
    expect(screen.getByText("Two")).toBeTruthy();
    expect(screen.queryByText("Pick one")).toBeNull();
  });

  it("announces the chosen label as its value, so a named control still says what is chosen", () => {
    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        defaultValue="2"
        placeholder="Pick one"
      />,
    );
    expect(
      screen.getByRole("combobox", { name: "Region" }).props.accessibilityValue,
    ).toEqual({ text: "Two" });
  });

  it("shows the swatch of the chosen option in the control", () => {
    render(
      <Select
        accessibilityLabel="Region"
        options={[{ label: "Dusk", value: "dusk", swatch: <Text>#</Text> }]}
        defaultValue="dusk"
      />,
    );
    expect(screen.getByText("#", { includeHiddenElements: true })).toBeTruthy();
  });

  it("opens the options as a sheet and announces that it is expanded", () => {
    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        placeholder="Pick one"
      />,
    );
    expect(screen.queryByRole("option")).toBeNull();
    fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getAllByRole("option")).toHaveLength(3);
    expect(screen.getByRole("combobox").props.accessibilityState).toMatchObject(
      {
        expanded: true,
      },
    );
  });

  it("chooses an option, tells onValueChange and closes", () => {
    const onValueChange = jest.fn();

    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        placeholder="Pick one"
        onValueChange={onValueChange}
      />,
    );
    fireEvent.press(screen.getByRole("combobox"));
    fireEvent.press(screen.getByRole("option", { name: "Two" }));
    expect(onValueChange).toHaveBeenCalledWith("2");
    expect(screen.queryByRole("option")).toBeNull();
    expect(screen.getByText("Two")).toBeTruthy();
  });

  it("follows `value` when it is controlled", () => {
    render(<Select accessibilityLabel="Region" options={OPTIONS} value="1" />);
    fireEvent.press(screen.getByRole("combobox"));
    fireEvent.press(screen.getByRole("option", { name: "Two" }));
    expect(screen.getByText("One")).toBeTruthy();
  });

  it("marks the current option as selected", () => {
    render(
      <Select accessibilityLabel="Region" options={OPTIONS} defaultValue="2" />,
    );
    fireEvent.press(screen.getByRole("combobox"));
    expect(
      screen.getByRole("option", { name: /Two/ }).props.accessibilityState,
    ).toMatchObject({ selected: true });
    expect(
      screen.getByRole("option", { name: "One" }).props.accessibilityState,
    ).not.toMatchObject({ selected: true });
  });

  it("announces a disabled option and does not choose it", () => {
    const onValueChange = jest.fn();

    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.press(screen.getByRole("combobox"));
    const option = screen.getByRole("option", { name: "Three" });

    expect(option.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(option);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("closes from a press on the backdrop and from the Android back button", () => {
    render(<Select accessibilityLabel="Region" options={OPTIONS} />);
    fireEvent.press(screen.getByRole("combobox"));
    // the backdrop is hidden from assistive technology, so only the tree finds it
    fireEvent.press(
      screen.UNSAFE_getAllByProps({ importantForAccessibility: "no" })[0],
    );
    expect(screen.queryByRole("option")).toBeNull();
    fireEvent.press(screen.getByRole("combobox"));
    act(() => screen.UNSAFE_getByType(NativeModal).props.onRequestClose());
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("does not open when it is disabled", () => {
    render(<Select accessibilityLabel="Region" options={OPTIONS} disabled />);
    const trigger = screen.getByRole("combobox");

    expect(trigger.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(trigger);
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("gives an invalid select the error border, as the web does", () => {
    render(
      <>
        <Select accessibilityLabel="Region" testID="ok" options={OPTIONS} />
        <Select
          accessibilityLabel="Region"
          testID="bad"
          options={OPTIONS}
          invalid
        />
      </>,
    );
    const border = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style).borderTopColor;

    expect(border("bad")).not.toBe(border("ok"));
  });

  it("says an invalid select is invalid to a screen reader, with the label it is given and before the caller's hint", () => {
    render(
      <>
        <Select
          accessibilityLabel="Region"
          testID="ok"
          options={OPTIONS}
          accessibilityHint="Opens a list"
        />
        <Select
          accessibilityLabel="Region"
          testID="bad"
          options={OPTIONS}
          invalid
        />
        <Select
          accessibilityLabel="Region"
          testID="named"
          options={OPTIONS}
          invalid
          invalidLabel="No válido"
          accessibilityHint="Opens a list"
        />
      </>,
    );
    expect(screen.getByTestId("ok").props.accessibilityHint).toBe(
      "Opens a list",
    );
    expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
      "Invalid entry",
    );
    expect(screen.getByTestId("named").props.accessibilityHint).toBe(
      "No válido, Opens a list",
    );
  });

  it("warns in development when no name reaches the control, and not when one does", () => {
    const warn = jest
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);

    render(<Select accessibilityLabel="Region" options={OPTIONS} />);
    expect(warn).not.toHaveBeenCalled();
    render(<Select options={OPTIONS} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain(
      "BHT__Select has a role that needs an accessible name",
    );
    warn.mockRestore();
  });

  it("passes the consumer's handlers and hit area on, after the block's own", () => {
    const onPressIn = jest.fn();

    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        onPressIn={onPressIn}
        hitSlop={8}
      />,
    );
    const trigger = screen.getByRole("combobox");

    fireEvent(trigger, "pressIn");
    expect(onPressIn).toHaveBeenCalledTimes(1);
    // the block's own handler ran too: the control dims while it is pressed
    expect(
      StyleSheet.flatten(screen.getByRole("combobox").props.style).opacity,
    ).toBe(0.88);
    expect(trigger.props.hitSlop).toBe(8);
  });

  it("draws the chevron whole, in a box its line fits", () => {
    render(
      <Select
        accessibilityLabel="Region"
        options={OPTIONS}
        placeholder="Pick one"
      />,
    );
    const style = StyleSheet.flatten(
      screen.getByText("▼", { includeHiddenElements: true }).props.style,
    ) as { height: number; lineHeight: number; fontSize: number };

    // a box shorter than the line cut the glyph to a dot
    expect(style.height).toBeGreaterThanOrEqual(style.lineHeight);
    expect(style.lineHeight).toBeGreaterThanOrEqual(style.fontSize);
  });
});
