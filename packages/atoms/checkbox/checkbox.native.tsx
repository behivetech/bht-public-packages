import {
  invalidHint,
  pressHandlers,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { useState } from "react";
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { checkbox } from "./checkbox.block.native";

export type CheckedState = boolean | "indeterminate";

export interface CheckboxProps extends Omit<
  PressableProps,
  "style" | "children" | "onPress"
> {
  /** The checked state, for a controlled checkbox */
  checked?: CheckedState;
  /** The initial state of an uncontrolled checkbox; defaults to unchecked */
  defaultChecked?: CheckedState;
  /** Called with the next state when the checkbox is pressed */
  onCheckedChange?: (checked: CheckedState) => void;
  /** Marks the field as invalid: adds the invalid look, and a screen reader says `invalidLabel` after the checkbox's name and state */
  invalid?: boolean;
  /** What a screen reader says for an invalid checkbox, for translation; defaults to "Invalid entry" */
  invalidLabel?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof checkbox>;
}

/**
 * The React Native renderer of Checkbox: the same block as the web one, with the same `checked`,
 * `defaultChecked`, `onCheckedChange` and `invalid` props. Pressing an indeterminate checkbox checks it.
 *
 * The box is 20 dp in a 44 dp press target: a `hitSlop` of 12 dp on every side, which takes no room in the
 * layout and is cut where the parent's bounds end (give the box room there). A `hitSlop` you pass replaces the block's. React Native has no invalid state, so an invalid
 * checkbox says `invalidLabel` in its accessibility hint, before a hint of your own.
 */
export const Checkbox = ({
  checked,
  defaultChecked = false,
  onCheckedChange,
  invalid = false,
  invalidLabel = "Invalid entry",
  accessibilityHint,
  style,
  styles,
  ...rest
}: CheckboxProps) => {
  const [internalChecked, setInternalChecked] =
    useState<CheckedState>(defaultChecked);
  const currentChecked = checked ?? internalChecked;
  const [rootProps, childProps] = useBlock(
    checkbox,
    {
      checked: currentChecked === true,
      indeterminate: currentChecked === "indeterminate",
      invalid,
      disabled: rest.disabled === true,
      // a checked or indeterminate invalid checkbox takes the error fill (the web has a compound selector for it)
      invalidFilled: invalid && currentChecked !== false,
    },
    {
      style,
      styles,
      a11y: { hint: invalidHint(invalid, invalidLabel, accessibilityHint) },
      // The block's own handlers track its states; the consumer's are called after them, not replaced by the spread.
      handlers: pressHandlers(rest),
      hitSlop: rest.hitSlop,
    },
  );

  const handlePress = () => {
    const next = currentChecked !== true;

    if (checked === undefined) {
      setInternalChecked(next);
    }
    onCheckedChange?.(next);
  };

  return (
    <Pressable {...rest} {...rootProps} onPress={handlePress}>
      {currentChecked !== false && (
        <Text {...childProps("indicator")}>
          {currentChecked === "indeterminate" ? "–" : "✓"}
        </Text>
      )}
    </Pressable>
  );
};
