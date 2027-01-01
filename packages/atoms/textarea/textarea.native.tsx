import {
  invalidHint,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { useState } from "react";
import {
  PixelRatio,
  TextInput,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from "react-native";
import { textarea } from "./textarea.block.native";

type InputFocusEvent = Parameters<NonNullable<TextInputProps["onFocus"]>>[0];
type InputBlurEvent = Parameters<NonNullable<TextInputProps["onBlur"]>>[0];

const DEFAULT_ROWS = 4;
/** The height of one line of the field's text at the default text size, in dp: it scales with the person's text size. */
const LINE_HEIGHT = 20;
/** The field's top and bottom padding and border, in dp. */
const FRAME_HEIGHT = 18;

/** How tall a field of this many lines is, in dp, at the person's text size. */
const heightOf = (lines: number) =>
  Math.round(lines * LINE_HEIGHT * PixelRatio.getFontScale()) + FRAME_HEIGHT;

export interface TextareaProps extends Omit<TextInputProps, "style"> {
  /** Marks the field as invalid: adds the invalid look, and a screen reader says `invalidLabel` after the field's name and value */
  invalid?: boolean;
  /** What a screen reader says for an invalid field, for translation; defaults to "Invalid entry" */
  invalidLabel?: string;
  /** Makes the field uneditable, dims it and announces it as disabled, as the web's `disabled` does; `editable={false}` does the same */
  disabled?: boolean;
  /**
   * How many lines tall the field starts, on both platforms; defaults to 4. It grows as more lines are typed.
   */
  rows?: number;
  /** How many lines tall the field may grow before its text scrolls inside it; omit and it keeps growing with its text */
  maxRows?: number;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<TextStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof textarea>;
}

/**
 * The React Native renderer of Textarea: a multiline `TextInput` in the same block as the web one, whose first
 * line sits at the top, right under the padding (it has no `lineHeight` on native: do not give it one in
 * `style`). It starts `rows` lines tall and grows as you type, up to `maxRows` lines when that is given, then
 * scrolls. A focused field takes the primary border, and a `disabled` (or `editable={false}`) one is dimmed. React
 * Native has no invalid state, so an invalid field says `invalidLabel` in its accessibility hint, before a hint
 * of your own; inside a `FormField`, the field announces the error text.
 */
export const Textarea = ({
  invalid = false,
  invalidLabel = "Invalid entry",
  disabled = false,
  editable,
  accessibilityHint,
  rows = DEFAULT_ROWS,
  maxRows,
  style,
  styles,
  onFocus,
  onBlur,
  onPressIn,
  onPressOut,
  ...rest
}: TextareaProps) => {
  const isDisabled = disabled || editable === false;
  // the focus look is a variant of the block (see `focused` there), on while the input has focus
  const [isFocused, setIsFocused] = useState(false);
  const [rootProps] = useBlock(
    textarea,
    { invalid, disabled: isDisabled, focused: isFocused && !isDisabled },
    {
      // the height in lines first, so the consumer's `style` wins
      style: [
        {
          minHeight: heightOf(rows),
          ...(maxRows === undefined
            ? {}
            : { maxHeight: heightOf(Math.max(maxRows, rows)) }),
        },
        style,
      ],
      styles,
      a11y: { hint: invalidHint(invalid, invalidLabel, accessibilityHint) },
      // Given through `handlers`, so they are called after any the block has, never in place of them.
      handlers: {
        onFocus: (event: InputFocusEvent) => {
          setIsFocused(true);
          onFocus?.(event);
        },
        onBlur: (event: InputBlurEvent) => {
          setIsFocused(false);
          onBlur?.(event);
        },
        onPressIn: onPressIn ?? undefined,
        onPressOut: onPressOut ?? undefined,
      },
    },
  );

  return (
    <TextInput multiline {...rest} editable={!isDisabled} {...rootProps} />
  );
};
