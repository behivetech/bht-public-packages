import {
  invalidHint,
  pressHandlers,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { useState } from "react";
import {
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { toggle } from "./toggle.block.native";

export interface ToggleProps extends Omit<
  PressableProps,
  "style" | "children" | "onPress"
> {
  /** The checked state, for a controlled toggle */
  checked?: boolean;
  /** The initial state of an uncontrolled toggle; defaults to off */
  defaultChecked?: boolean;
  /** Called with the next state when the toggle is pressed */
  onCheckedChange?: (checked: boolean) => void;
  /** Marks the field as invalid: adds the invalid look, and a screen reader says `invalidLabel` after the toggle's name and state */
  invalid?: boolean;
  /** What a screen reader says for an invalid toggle, for translation; defaults to "Invalid entry" */
  invalidLabel?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof toggle>;
}

/**
 * The React Native renderer of Toggle: the same block as the web one, with the same `checked`, `defaultChecked`,
 * `onCheckedChange` and `invalid` props. It is a `switch` that announces whether it is on. Name it with an
 * `accessibilityLabel`, or wrap it in `FormField`.
 *
 * The track is 44 by 24 dp in a 44 by 44 dp press target: a `hitSlop` of 10 dp above and below, which takes no
 * room in the layout and is cut where the parent's bounds end (give the track room there). A `hitSlop` you pass replaces the block's. React Native has no invalid
 * state, so an invalid toggle says `invalidLabel` in its accessibility hint, before a hint of your own.
 */
export const Toggle = ({
  checked,
  defaultChecked = false,
  onCheckedChange,
  invalid = false,
  invalidLabel = "Invalid entry",
  accessibilityHint,
  disabled,
  style,
  styles,
  ...rest
}: ToggleProps) => {
  const [internalChecked, setInternalChecked] = useState(defaultChecked);
  const currentChecked = checked ?? internalChecked;
  const [rootProps, childProps] = useBlock(
    toggle,
    { checked: currentChecked, invalid, disabled: Boolean(disabled) },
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
    const next = !currentChecked;

    if (checked === undefined) {
      setInternalChecked(next);
    }
    onCheckedChange?.(next);
  };

  return (
    <Pressable
      {...rest}
      {...rootProps}
      role="switch"
      // the block names the state only while it is on; a switch that is off says so too
      accessibilityState={{
        ...rootProps.accessibilityState,
        checked: currentChecked,
      }}
      disabled={disabled}
      onPress={handlePress}
    >
      <View {...childProps("thumb")} />
    </Pressable>
  );
};
