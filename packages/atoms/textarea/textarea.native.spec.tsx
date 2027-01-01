import { fireEvent, render, screen } from "@testing-library/react-native";
import { PixelRatio, StyleSheet } from "react-native";
import { Textarea } from "./textarea.native";

/** The height of a field of this many lines: 20 dp a line at the text size in use, plus 18 dp of padding and border. */
const tall = (lines: number) =>
  Math.round(lines * 20 * PixelRatio.getFontScale()) + 18;

describe("Textarea (native)", () => {
  it("is a multiline input four lines tall, with the placeholder color from the block", () => {
    render(<Textarea testID="field" placeholder="Notes" />);
    const field = screen.getByTestId("field");

    expect(field.props.multiline).toBe(true);
    expect(StyleSheet.flatten(field.props.style).minHeight).toBe(tall(4));
    expect(field.props.placeholderTextColor).toBeTruthy();
  });

  it("starts rows lines tall and grows with its text, up to maxRows when given", () => {
    render(
      <>
        <Textarea testID="short" rows={2} />
        <Textarea testID="tall" rows={8} />
        <Textarea testID="capped" rows={2} maxRows={6} />
      </>,
    );
    const box = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style);

    expect(box("short").minHeight).toBe(tall(2));
    expect(box("tall").minHeight).toBe(tall(8));
    // no cap and no line count: the field is as tall as its text once that is more than `rows` lines
    expect(box("short").maxHeight).toBeUndefined();
    expect(screen.getByTestId("short").props.numberOfLines).toBeUndefined();
    expect(box("capped").maxHeight).toBe(tall(6));
  });

  it("changes the border color when invalid", () => {
    render(
      <>
        <Textarea testID="plain" />
        <Textarea testID="bad" invalid />
      </>,
    );
    const plain = StyleSheet.flatten(screen.getByTestId("plain").props.style);
    const bad = StyleSheet.flatten(screen.getByTestId("bad").props.style);

    expect(bad.borderTopColor).not.toBe(plain.borderTopColor);
  });

  it("appends the style it is given", () => {
    render(<Textarea testID="field" style={{ opacity: 0.5 }} />);
    expect(
      StyleSheet.flatten(screen.getByTestId("field").props.style),
    ).toMatchObject({ opacity: 0.5 });
  });

  it("calls the consumer's focus and blur handlers (blur validation relies on them)", () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();

    render(<Textarea testID="field" onFocus={onFocus} onBlur={onBlur} />);
    const field = screen.getByTestId("field");

    fireEvent(field, "focus");
    expect(onFocus).toHaveBeenCalledTimes(1);
    fireEvent(field, "blur");
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("starts its first line at the top, inside the field's padding", () => {
    render(<Textarea testID="field" />);
    const style = StyleSheet.flatten(screen.getByTestId("field").props.style);

    // Android centers a multiline input's text unless it is told otherwise
    expect(style.textAlignVertical).toBe("top");
    expect(style).toMatchObject({
      paddingTop: 8,
      paddingBottom: 8,
      paddingLeft: 12,
      paddingRight: 12,
      fontSize: 16,
    });
    // no line height: on iOS it would put the extra room above each line, and the first line below the padding
    expect(style.lineHeight).toBeUndefined();
  });

  it("takes the primary border and an inner outline while it is focused, and the error ones when invalid", () => {
    render(
      <>
        <Textarea testID="plain" />
        <Textarea testID="bad" invalid />
      </>,
    );
    const styleOf = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style);
    const resting = styleOf("plain").borderTopColor;

    fireEvent(screen.getByTestId("plain"), "focus");
    fireEvent(screen.getByTestId("bad"), "focus");
    expect(styleOf("plain")).toMatchObject({
      outlineWidth: 1,
      outlineOffset: -2,
    });
    expect(styleOf("plain").borderTopColor).not.toBe(resting);
    expect(styleOf("bad").outlineColor).toBe(styleOf("bad").borderTopColor);
    expect(styleOf("bad").outlineColor).not.toBe(styleOf("plain").outlineColor);
    fireEvent(screen.getByTestId("plain"), "blur");
    expect(styleOf("plain").outlineWidth).toBeUndefined();
  });

  it.each([
    ["disabled", { disabled: true }],
    ["editable={false}", { editable: false }],
  ])(
    "is dimmed, uneditable and announced as disabled with %s",
    (_name, props) => {
      render(<Textarea testID="field" {...props} />);
      const field = screen.getByTestId("field");

      expect(field.props.editable).toBe(false);
      expect(field.props.accessibilityState).toMatchObject({ disabled: true });
      expect(StyleSheet.flatten(field.props.style).opacity).toBe(0.45);
    },
  );

  it("says an invalid field is invalid to a screen reader, with the label it is given", () => {
    render(
      <>
        <Textarea testID="ok" />
        <Textarea testID="bad" invalid />
        <Textarea testID="named" invalid invalidLabel="No válido" />
      </>,
    );
    expect(screen.getByTestId("ok").props.accessibilityHint).toBeUndefined();
    expect(screen.getByTestId("bad").props.accessibilityHint).toBe(
      "Invalid entry",
    );
    expect(screen.getByTestId("named").props.accessibilityHint).toBe(
      "No válido",
    );
  });
});
