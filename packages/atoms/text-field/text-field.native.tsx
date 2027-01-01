import {
  invalidHint,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { assignRef, holdsText } from "@behivetech/blocks.core/native";
import {
  useCallback,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from "react-native";
import { textField } from "./text-field.block.native";

type InputFocusEvent = Parameters<NonNullable<TextInputProps["onFocus"]>>[0];
type InputBlurEvent = Parameters<NonNullable<TextInputProps["onBlur"]>>[0];

export interface TextFieldProps extends Omit<TextInputProps, "style"> {
  /** Marks the field as invalid: adds the invalid look, and a screen reader says `invalidLabel` after the field's name and value */
  invalid?: boolean;
  /** What a screen reader says for an invalid field, for translation; defaults to "Invalid entry" */
  invalidLabel?: string;
  /** Makes the field uneditable, dims it and announces it as disabled, as the web's `disabled` does; `editable={false}` does the same */
  disabled?: boolean;
  /** An icon drawn inside the field before the text, such as a search glyph; decorative, so it is hidden from assistive technology and the field still needs its own `accessibilityLabel`. With no `icon` and no `allowClear` the field is the bare `TextInput` */
  icon?: ReactNode;
  /** Shows a clear button inside the field while it has a value: it empties the field and calls `onChangeText("")`, so controlled and uncontrolled fields both work, and keeps focus in the field. It is not shown on a disabled or read-only field */
  allowClear?: boolean;
  /** Accessible name of the clear button, for translation; defaults to "Clear" */
  clearLabel?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<TextStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof textField>;
}

/**
 * The React Native renderer of TextField: the same block as the web one. The placeholder color comes from the
 * block's `::placeholder` rule, a focused field takes the primary border, and a `disabled` (or
 * `editable={false}`) one is dimmed. React Native has no invalid state, so an invalid field says `invalidLabel`
 * in its accessibility hint, before a hint of your own.
 *
 * The text is centered by the field's equal top and bottom padding and its 44 dp minimum height. Do not give
 * it a `lineHeight` in `style`: a one-line iOS input with one drops its text to the bottom while it is edited.
 */
/** The clear button's mark: a symbol, not text, since the button is named by `clearLabel`. */
const CLEAR_GLYPH = "✕";

const hasText = (value: unknown): boolean => value != null && value !== "";

export const TextField = ({
  invalid = false,
  invalidLabel = "Invalid entry",
  disabled = false,
  icon,
  allowClear = false,
  clearLabel = "Clear",
  editable,
  accessibilityHint,
  style,
  styles,
  value,
  defaultValue,
  onChangeText,
  onFocus,
  onBlur,
  onPressIn,
  onPressOut,
  ...rest
}: TextFieldProps) => {
  const isDisabled = disabled || editable === false;
  // the focus look is a variant of the block (see `focused` there), on while the input has focus
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);
  // A consumer's `ref` arrives as a prop (react-hook-form focuses a control through it): it gets the input too.
  const consumerRef = (rest as { ref?: Ref<ComponentRef<typeof TextInput>> })
    .ref;
  const setInput = useCallback(
    (node: ComponentRef<typeof TextInput> | null) => {
      inputRef.current = node;

      const cleanup = assignRef(consumerRef, node);

      // a cleanup of its own, so the consumer's runs: React calls a ref that returns one with no `null`
      return () => {
        inputRef.current = null;

        if (cleanup) {
          cleanup();
        } else {
          assignRef(consumerRef, null);
        }
      };
    },
    [consumerRef],
  );
  // An uncontrolled field has no value to read in render, so it keeps whether it holds text.
  const [typed, setTyped] = useState(hasText(defaultValue));
  const hasIcon = Boolean(icon);
  const filled = value === undefined ? typed : hasText(value);
  const showClear =
    allowClear && filled && !isDisabled && rest.readOnly !== true;
  const [rootProps, childProps] = useBlock(
    textField,
    {
      invalid,
      disabled: isDisabled,
      focused: isFocused && !isDisabled,
      withIcon: hasIcon,
      clearable: allowClear,
    },
    {
      style,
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

  const handleChangeText = (text: string) => {
    setTyped(hasText(text));
    onChangeText?.(text);
  };
  // `clear()` empties the input without a change event, so the owner is told here, as typing would.
  const clear = () => {
    inputRef.current?.clear();
    handleChangeText("");
    inputRef.current?.focus();
  };

  const input = (
    <TextInput
      {...rest}
      ref={setInput}
      value={value}
      defaultValue={defaultValue}
      onChangeText={allowClear ? handleChangeText : onChangeText}
      editable={!isDisabled}
      {...rootProps}
    />
  );

  return hasIcon || allowClear ? (
    <View {...childProps("field")}>
      {hasIcon && (
        <View
          {...childProps("icon")}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {holdsText(icon) ? (
            <Text {...childProps("iconText")}>{icon}</Text>
          ) : (
            icon
          )}
        </View>
      )}
      {input}
      {showClear && (
        <Pressable
          {...(childProps("clear") as unknown as PressableProps)}
          role="button"
          accessibilityLabel={clearLabel}
          onPress={clear}
        >
          <Text {...childProps("clearMark")} accessibilityElementsHidden>
            {CLEAR_GLYPH}
          </Text>
        </Pressable>
      )}
    </View>
  ) : (
    input
  );
};
