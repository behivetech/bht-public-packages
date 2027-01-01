import {
  invalidHint,
  OverlayHost,
  OverlayWindow,
  pressHandlers,
  useBlock,
  useSafeArea,
  warnUnnamed,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode, useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { select } from "./select.block.native";
import { selectContent } from "./select-content.block.native";
import { selectItem } from "./select-item.block.native";
import type { SelectOption } from "./select";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { SelectOption } from "./select";

export interface SelectProps extends Omit<
  PressableProps,
  "style" | "children" | "onPress"
> {
  /** Options rendered in the sheet */
  options: SelectOption[];
  /** Controlled selected value */
  value?: string;
  /** Initial selected value for uncontrolled usage */
  defaultValue?: string;
  /** Called with the new value when the selection changes */
  onValueChange?: (value: string) => void;
  /** Text shown when no value is selected */
  placeholder?: string;
  /** Web only (form validation): has no effect on native */
  required?: boolean;
  /** Web only (the form field name submitted with the value): has no effect on native */
  name?: string;
  /** Marks the field as invalid: adds the invalid look, and a screen reader says `invalidLabel` after the control's name and value */
  invalid?: boolean;
  /** What a screen reader says for an invalid control, for translation; defaults to "Invalid entry" */
  invalidLabel?: string;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof select>;
  /** Additional styles for the options sheet, appended after the block's own and after the safe-area margin */
  sheetStyle?: StyleProp<ViewStyle>;
  /** An override block for the options sheet made with `defineBlock`; it wins over the block's own styles. */
  contentStyles?: StylesFor<typeof selectContent>;
  /** An override block for each option made with `defineBlock`; it wins over the block's own styles. */
  itemStyles?: StylesFor<typeof selectItem>;
}

interface OptionRowProps {
  option: SelectOption;
  selected: boolean;
  onChoose: (value: string) => void;
  styles?: StylesFor<typeof selectItem>;
}

/** One option in the sheet. */
const OptionRow = ({ option, selected, onChoose, styles }: OptionRowProps) => {
  const { label, value, disabled = false, swatch } = option;
  const [rootProps, childProps] = useBlock(
    selectItem,
    { disabled, highlighted: false, selected },
    { styles },
  );

  return (
    <Pressable
      {...rootProps}
      disabled={disabled}
      onPress={() => onChoose(value)}
    >
      <View {...childProps("main")}>
        {swatch !== undefined && (
          <View
            {...childProps("swatch")}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {swatch}
          </View>
        )}
        <Text {...childProps("label")}>{label}</Text>
      </View>
      {selected && (
        <Text
          {...childProps("indicator")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {"✓"}
        </Text>
      )}
    </Pressable>
  );
};

/** The label of the chosen option, or the placeholder (the swatch is drawn beside it). */
const shown = (option: SelectOption | undefined, placeholder?: string) =>
  option === undefined ? placeholder : option.label;

/**
 * The React Native renderer of Select: the same block and the same `options`, `value`, `defaultValue`,
 * `onValueChange`, `placeholder` and `invalid` props as the web one. The control is a `combobox` that opens
 * the options as a sheet in React Native's `Modal`: a tap outside the sheet and the Android back button
 * close it, choosing an option closes it, and a screen reader stays inside it. `required` and `name` are
 * web-only (a native control is not in a form) and the sheet appears with no animation. The control announces
 * the chosen label as its value, after its `accessibilityLabel`. React Native has no invalid state, so an
 * invalid control says `invalidLabel` in its accessibility hint, before a hint of your own. Your press, hover
 * and focus handlers are called after the block's own, and a `hitSlop` you pass is the control's. Name it with an
 * `accessibilityLabel`: development warns when no name reaches the control.
 *
 * Safe area: the sheet sits 16 dp inside the safe area, above the home indicator: the insets of
 * `react-native-safe-area-context` (the app's `SafeAreaProvider`) are its margin. An edge's own margin in
 * `sheetStyle` still wins (`marginBottom`, not the `margin` shorthand, which React Native ranks below it), and
 * without the library or its provider the sheet sits 16 dp above the bottom of the screen as before. A toast
 * shown while the sheet is open is drawn above it.
 */
export const Select = ({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled,
  invalid = false,
  invalidLabel = "Invalid entry",
  accessibilityHint,
  style,
  styles,
  sheetStyle,
  contentStyles,
  itemStyles,
  // `required` and `name` are web-only: they are accepted so one screen type-checks on both platforms,
  // and travel in `rest`, where the `Pressable` ignores them
  ...rest
}: SelectProps) => {
  const [internalValue, setInternalValue] = useState(defaultValue);
  const currentValue = value ?? internalValue;
  const [isOpen, setIsOpen] = useState(false);
  const chosen = options.find((option) => option.value === currentValue);
  const [rootProps, childProps] = useBlock(
    select,
    {
      disabled: Boolean(disabled),
      invalid,
      open: isOpen,
      placeholder: chosen === undefined,
    },
    {
      style,
      styles,
      // a `combobox` needs a name: the consumer's `accessibilityLabel` reaches the control through `...rest`
      a11y: {
        named: true,
        hint: invalidHint(invalid, invalidLabel, accessibilityHint),
      },
      // The block's own handlers track its states; the consumer's are called after them, not replaced by the spread.
      handlers: pressHandlers(rest),
      hitSlop: rest.hitSlop,
    },
  );
  // `named: true` above is checked by nothing else: development says so when no name reaches the control
  const {
    accessibilityLabel,
    accessibilityLabelledBy,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
  } = rest;

  useEffect(() => {
    warnUnnamed(select.name, [
      accessibilityLabel,
      ariaLabel,
      accessibilityLabelledBy,
      ariaLabelledBy,
    ]);
  }, [accessibilityLabel, ariaLabel, accessibilityLabelledBy, ariaLabelledBy]);
  const safeArea = useSafeArea();
  const [contentProps, contentChildProps] = useBlock(
    selectContent,
    { open: isOpen, closed: !isOpen },
    // the insets first, so a margin in the consumer's `sheetStyle` wins
    { style: [safeArea.margin, sheetStyle], styles: contentStyles },
  );

  const choose = (next: string) => {
    if (value === undefined) {
      setInternalValue(next);
    }
    onValueChange?.(next);
    setIsOpen(false);
  };
  const label: ReactNode = shown(chosen, placeholder);

  return (
    <>
      <Pressable
        {...rest}
        {...rootProps}
        accessibilityState={{
          ...rootProps.accessibilityState,
          expanded: isOpen,
        }}
        accessibilityValue={
          typeof label === "string" ? { text: label } : undefined
        }
        disabled={disabled}
        onPress={() => setIsOpen(true)}
      >
        {chosen?.swatch !== undefined && (
          <View
            {...childProps("swatch")}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {chosen.swatch}
          </View>
        )}
        <Text {...childProps("value")} numberOfLines={1}>
          {label}
        </Text>
        <Text
          {...childProps("chevron")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {isOpen ? "▲" : "▼"}
        </Text>
      </Pressable>
      <OverlayWindow
        transparent
        visible={isOpen}
        statusBarTranslucent
        animationType="none"
        onRequestClose={() => setIsOpen(false)}
      >
        {/* the view a screen reader stays in: the sheet and the layer a toast is drawn in (the backdrop is hidden from it) */}
        <View {...contentChildProps("layer")} accessibilityViewIsModal>
          <Pressable
            {...contentChildProps("backdrop")}
            accessible={false}
            importantForAccessibility="no"
            onPress={() => setIsOpen(false)}
          />
          <View {...contentProps}>
            <ScrollView>
              <View {...contentChildProps("viewport")}>
                {options.map((option) => (
                  <OptionRow
                    key={option.value}
                    option={option}
                    selected={option.value === currentValue}
                    onChoose={choose}
                    styles={itemStyles}
                  />
                ))}
              </View>
            </ScrollView>
          </View>
          {/* the layer a toast is drawn in while the sheet is open */}
          <OverlayHost />
        </View>
      </OverlayWindow>
    </>
  );
};
