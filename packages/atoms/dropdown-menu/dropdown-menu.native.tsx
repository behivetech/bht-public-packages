import {
  holdsText,
  OverlayHost,
  OverlayWindow,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useState,
} from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { dropdownMenuContent } from "./dropdown-menu-content.block.native";
import { dropdownMenuItem } from "./dropdown-menu-item.block.native";
import { useMenuPlace } from "./dropdown-menu-place.native";
import type { DropdownMenuItem } from "./dropdown-menu";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { DropdownMenuItem } from "./dropdown-menu";

export interface DropdownMenuProps {
  /** Element that opens the menu. It sits in a `button` that opens the menu when pressed, so an element that takes no `onPress` (an `Avatar`, a `View`) works too; an element that does take one is called first. The button takes the element's `accessibilityLabel` and `disabled` */
  trigger: ReactNode;
  /** Items rendered in the menu */
  items: DropdownMenuItem[];
  /** Called with the selected item's id when an item is chosen */
  onSelect: (id: string) => void;
  /** Controlled open state */
  open?: boolean;
  /** Called when the open state changes (trigger press, item select, a tap outside, the Android back button) */
  onOpenChange?: (open: boolean) => void;
  /** A heading above the items, for example "Switch organization"; omit for none */
  heading?: string;
  /** How the menu lines up with its trigger: its start edge, its center or its end edge; defaults to "start" */
  align?: "start" | "center" | "end";
  /** Additional styles for the menu, appended after the block's own and after the place worked out for it */
  style?: StyleProp<ViewStyle>;
  /** An override block for the menu panel made with `defineBlock`, typed to its children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof dropdownMenuContent>;
  /** An override block for each item made with `defineBlock`, typed to its children and variants; it wins over the block's own styles. */
  itemStyles?: StylesFor<typeof dropdownMenuItem>;
}

interface TriggerProps {
  accessible?: boolean;
  accessibilityLabel?: string;
  disabled?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
}

interface MenuRowProps {
  item: DropdownMenuItem;
  onChoose: (id: string) => void;
  styles?: StylesFor<typeof dropdownMenuItem>;
}

/** One item: a `menuitem`, or a `radio` when the item is a choice (`checked` is set). */
const MenuRow = ({ item, onChoose, styles }: MenuRowProps) => {
  const { id, label, disabled = false, icon, checked } = item;
  const isChoice = checked !== undefined;
  const [rootProps, childProps] = useBlock(
    dropdownMenuItem,
    { checked: checked === true, disabled },
    { styles },
  );
  // an icon given as text (an emoji) renders only inside a `Text` on native; it takes the row's text color
  const IconWrapper = holdsText(icon) ? Text : View;

  return (
    <Pressable
      {...rootProps}
      role={isChoice ? "radio" : "menuitem"}
      accessibilityState={{
        ...rootProps.accessibilityState,
        ...(isChoice ? { checked: checked === true } : {}),
      }}
      disabled={disabled}
      onPress={() => onChoose(id)}
    >
      {icon !== undefined && (
        <IconWrapper
          {...childProps("icon")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {icon}
        </IconWrapper>
      )}
      <Text {...childProps("label")}>{label}</Text>
      {checked === true && (
        <Text
          {...childProps("check")}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {"✓"}
        </Text>
      )}
    </Pressable>
  );
};

/**
 * The React Native renderer of DropdownMenu: the same block and the same `trigger`, `items`, `onSelect`,
 * `open`, `onOpenChange`, `heading` and `align` props as the web one, drawn in React Native's `Modal`: a tap
 * outside the menu and the Android back button close it, choosing an item closes it, and a screen reader stays
 * inside it. Items are `menuitem`s, and the items that are choices (`checked` is set) are `radio`s in a group.
 * `className` is `style` here, and the menu appears with no animation.
 *
 * The menu is anchored to its trigger as the web's is: it is measured, then placed below the trigger, or above it
 * when it does not fit below and there is more room above, lined up with the trigger's start edge, center or end
 * edge (`align`, which follows a right-to-left layout), and kept inside the safe area, 8 dp from its edges (the
 * insets of `react-native-safe-area-context` when the app has it and its `SafeAreaProvider`). It is never taller
 * than the room on its side, so the rows scroll. A toast shown while the menu is open is drawn above it.
 */
export const DropdownMenu = ({
  trigger,
  items,
  onSelect,
  open,
  onOpenChange,
  heading,
  align = "start",
  style,
  styles,
  itemStyles,
}: DropdownMenuProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const { opener, layer, measureFrame, measureMenu, place } = useMenuPlace(
    isOpen,
    align,
  );
  const [rootProps, childProps] = useBlock(
    dropdownMenuContent,
    // hidden until it has been measured and placed, so it is never seen anywhere else
    { open: isOpen, closed: !isOpen, measuring: place === undefined },
    // the place first, so the consumer's `style` wins
    { style: [place, style], styles },
  );

  const handleOpenChange = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const choose = (id: string) => {
    onSelect(id);
    handleOpenChange(false);
  };

  const hasChoices = items.some((item) => item.checked !== undefined);
  // Once any item is a choice, items that are not choices are actions: they follow the choices after a
  // separator, outside the radio group.
  const choices = hasChoices
    ? items.filter((item) => item.checked !== undefined)
    : items;
  const actions = hasChoices
    ? items.filter((item) => item.checked === undefined)
    : [];
  const toRow = (item: DropdownMenuItem) => (
    <MenuRow key={item.id} item={item} onChoose={choose} styles={itemStyles} />
  );

  const own = isValidElement(trigger)
    ? (trigger.props as TriggerProps)
    : undefined;
  // A press on the trigger runs the element's own `onPress` first, then opens or closes the menu.
  const press = (event: GestureResponderEvent) => {
    own?.onPress?.(event);
    handleOpenChange(!isOpen);
  };
  // The trigger sits in a `button` of its own, so an element that takes no `onPress` (an `Avatar`, a `View`)
  // still opens the menu, and a screen reader can activate it; that button is the one stop for a screen
  // reader, so the element is not one, and an element that does take `onPress` gets the same press for a touch.
  const button = (
    <Pressable
      {...childProps("opener")}
      ref={opener}
      role="button"
      accessibilityLabel={own?.accessibilityLabel}
      accessibilityState={{ expanded: isOpen, disabled: own?.disabled }}
      disabled={own?.disabled}
      onPress={press}
    >
      {isValidElement(trigger)
        ? cloneElement(trigger as ReactElement<TriggerProps>, {
            accessible: false,
            onPress: press,
          })
        : trigger}
    </Pressable>
  );

  return (
    <>
      {button}
      <OverlayWindow
        transparent
        visible={isOpen}
        statusBarTranslucent
        animationType="none"
        onRequestClose={() => handleOpenChange(false)}
      >
        {/* the view a screen reader stays in: the menu and the layer a toast is drawn in (the backdrop is hidden from it) */}
        <View
          {...childProps("layer")}
          ref={layer}
          collapsable={false}
          onLayout={measureFrame}
          accessibilityViewIsModal
        >
          <Pressable
            {...childProps("backdrop")}
            accessible={false}
            importantForAccessibility="no"
            onPress={() => handleOpenChange(false)}
          />
          <View
            {...rootProps}
            role="menu"
            accessibilityLabel={heading}
            onLayout={measureMenu}
          >
            {heading !== undefined && (
              <Text {...childProps("heading")} role="heading">
                {heading}
              </Text>
            )}
            <ScrollView>
              {hasChoices ? (
                <View role="radiogroup" accessibilityLabel={heading}>
                  {choices.map(toRow)}
                </View>
              ) : (
                choices.map(toRow)
              )}
              {actions.length > 0 && (
                <>
                  <View {...childProps("separator")} role="separator" />
                  {actions.map(toRow)}
                </>
              )}
            </ScrollView>
          </View>
          {/* the layer a toast is drawn in while the menu is open */}
          <OverlayHost />
        </View>
      </OverlayWindow>
    </>
  );
};
