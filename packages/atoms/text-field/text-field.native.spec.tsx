import { fireEvent, render, screen } from "@testing-library/react-native";
import { createRef, useState } from "react";
import { StyleSheet } from "react-native";
import { TextField } from "./text-field.native";

describe("TextField (native)", () => {
  it("renders a text input with the placeholder color from the block", () => {
    render(<TextField testID="field" placeholder="Name" />);
    const field = screen.getByTestId("field");

    expect(field.props.placeholder).toBe("Name");
    expect(field.props.placeholderTextColor).toBeTruthy();
  });

  it("changes the border color when invalid", () => {
    render(
      <>
        <TextField testID="plain" />
        <TextField testID="bad" invalid />
      </>,
    );
    const plain = StyleSheet.flatten(screen.getByTestId("plain").props.style);
    const bad = StyleSheet.flatten(screen.getByTestId("bad").props.style);

    expect(bad.borderTopColor).not.toBe(plain.borderTopColor);
  });

  it("appends the style it is given", () => {
    render(<TextField testID="field" style={{ opacity: 0.5 }} />);
    expect(
      StyleSheet.flatten(screen.getByTestId("field").props.style),
    ).toMatchObject({
      opacity: 0.5,
    });
  });

  it("calls the consumer's focus and blur handlers (blur validation relies on them)", () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();

    render(<TextField testID="field" onFocus={onFocus} onBlur={onBlur} />);
    const field = screen.getByTestId("field");

    fireEvent(field, "focus");
    expect(onFocus).toHaveBeenCalledTimes(1);
    fireEvent(field, "blur");
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  describe("where the text sits", () => {
    it("has no line height, so iOS does not drop the text to the bottom while it is typed", () => {
      render(
        <>
          <TextField testID="empty" placeholder="Name" />
          <TextField testID="typed" value="Ada" />
        </>,
      );
      ["empty", "typed"].forEach((id) =>
        expect(
          StyleSheet.flatten(screen.getByTestId(id).props.style).lineHeight,
        ).toBeUndefined(),
      );
    });

    it("centers one line with equal top and bottom padding in a 44 dp field", () => {
      render(<TextField testID="field" />);
      const style = StyleSheet.flatten(screen.getByTestId("field").props.style);

      expect(style.paddingTop).toBe(8);
      expect(style.paddingBottom).toBe(style.paddingTop);
      expect(style.minHeight).toBe(44);
      expect(style.height).toBeUndefined();
      expect(style.fontSize).toBe(16);
      // nothing pins the text to an edge
      expect(style.textAlignVertical).toBeUndefined();
    });
  });

  it("takes the primary border and an inner outline while it is focused, and the error ones when invalid", () => {
    render(
      <>
        <TextField testID="plain" />
        <TextField testID="bad" invalid />
      </>,
    );
    const styleOf = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style);
    const resting = styleOf("plain").borderTopColor;

    expect(styleOf("plain").outlineWidth).toBeUndefined();
    fireEvent(screen.getByTestId("plain"), "focus");
    fireEvent(screen.getByTestId("bad"), "focus");
    expect(styleOf("plain")).toMatchObject({
      outlineWidth: 1,
      outlineOffset: -2,
    });
    expect(styleOf("plain").borderTopColor).not.toBe(resting);
    expect(styleOf("plain").outlineColor).toBe(styleOf("plain").borderTopColor);
    // an invalid field keeps its error color while focused
    expect(styleOf("bad").outlineColor).toBe(styleOf("bad").borderTopColor);
    expect(styleOf("bad").outlineColor).not.toBe(styleOf("plain").outlineColor);
    fireEvent(screen.getByTestId("plain"), "blur");
    expect(styleOf("plain").outlineWidth).toBeUndefined();
    expect(styleOf("plain").borderTopColor).toBe(resting);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["editable={false}", { editable: false }],
  ])(
    "is dimmed, uneditable and announced as disabled with %s",
    (_name, props) => {
      render(<TextField testID="field" {...props} />);
      const field = screen.getByTestId("field");

      expect(field.props.editable).toBe(false);
      expect(field.props.accessibilityState).toMatchObject({ disabled: true });
      expect(StyleSheet.flatten(field.props.style).opacity).toBe(0.45);
    },
  );

  it("stays editable and undimmed by default", () => {
    render(<TextField testID="field" />);
    const field = screen.getByTestId("field");

    expect(field.props.editable).toBe(true);
    expect(StyleSheet.flatten(field.props.style).opacity).toBeUndefined();
  });

  describe("an invalid field", () => {
    it("says so to a screen reader, in its hint", () => {
      render(
        <>
          <TextField testID="ok" />
          <TextField testID="bad" invalid />
        </>,
      );
      expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
        "Invalid entry",
      );
      expect(screen.getByTestId("ok").props.accessibilityHint).toBeUndefined();
    });

    it("says the label it is given, before the caller's own hint", () => {
      render(
        <>
          <TextField
            testID="bad"
            invalid
            invalidLabel="No válido"
            accessibilityHint="Work address"
          />
          <TextField testID="ok" accessibilityHint="Work address" />
        </>,
      );
      expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
        "No válido, Work address",
      );
      expect(screen.getByTestId("ok").props.accessibilityHint).toBe(
        "Work address",
      );
    });
  });

  it("is the bare input, with no wrapper and no button, by default", () => {
    render(<TextField testID="field" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.toJSON()).toMatchObject({ type: "TextInput" });
  });

  it("draws the icon in the field, hidden from a screen reader", () => {
    render(<TextField testID="field" icon={"🔍"} />);

    expect(screen.queryByText("🔍")).toBeNull();
    expect(
      screen.getByText("🔍", { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByTestId("field").props.style).paddingLeft,
    ).toBeGreaterThan(12);
  });

  describe("allowClear", () => {
    it("shows the clear button only while the field has a value", () => {
      render(<TextField testID="field" allowClear />);

      expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
      fireEvent.changeText(screen.getByTestId("field"), "a");
      expect(screen.getByRole("button", { name: "Clear" })).toBeTruthy();
    });

    it("empties an uncontrolled field, tells onChangeText and hides the button", () => {
      const onChangeText = jest.fn();
      render(
        <TextField testID="field" allowClear onChangeText={onChangeText} />,
      );

      fireEvent.changeText(screen.getByTestId("field"), "abc");
      fireEvent.press(screen.getByRole("button", { name: "Clear" }));

      expect(onChangeText).toHaveBeenLastCalledWith("");
      expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    });

    it("clears a controlled field through onChangeText", () => {
      const Controlled = () => {
        const [value, setValue] = useState("hello");

        return (
          <TextField
            testID="field"
            allowClear
            value={value}
            onChangeText={setValue}
          />
        );
      };
      render(<Controlled />);

      fireEvent.press(screen.getByRole("button", { name: "Clear" }));

      expect(screen.getByTestId("field").props.value).toBe("");
      expect(screen.queryByRole("button", { name: "Clear" })).toBeNull();
    });

    it("names the button with clearLabel", () => {
      render(<TextField allowClear clearLabel="Vaciar" defaultValue="x" />);
      expect(screen.getByRole("button", { name: "Vaciar" })).toBeTruthy();
    });

    it.each([
      ["disabled", { disabled: true }],
      ["read-only", { readOnly: true }],
    ])("shows no button on a %s field", (_name, props) => {
      render(<TextField allowClear defaultValue="x" {...props} />);
      expect(screen.queryByRole("button")).toBeNull();
    });
  });

  it("hands the input to the ref it is given, with and without the clear button", () => {
    const plain = createRef<unknown>();
    const clearable = createRef<unknown>();

    render(
      <>
        <TextField testID="plain" {...{ ref: plain }} />
        <TextField testID="clearable" allowClear {...{ ref: clearable }} />
      </>,
    );

    expect(plain.current).toBeTruthy();
    expect(clearable.current).toBeTruthy();
  });
});
