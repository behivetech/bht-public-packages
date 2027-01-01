import {
  holdsText,
  OverlayHost,
  OverlayWindow,
  useBlock,
  useReducedMotion,
  useSafeArea,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import type { CardPadding } from "@behivetech/atoms.card";
import { drawer } from "./drawer.block.native";
import type { DrawerPlacement } from "./drawer";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { DrawerPlacement } from "./drawer";

export interface DrawerProps extends Omit<ViewProps, "style" | "children"> {
  /** Called when the drawer is dismissed (a tap on the backdrop, the Android back button, or the close button) */
  onClose: () => void;
  /** Optional header title; omit to render no header and no close button */
  title?: string;
  /** Accessible name of the close button, for translation; defaults to "Close" */
  closeLabel?: string;
  /** Accessible name of a drawer that has no `title` and no `accessibilityLabel`, for translation; defaults to "Dialog" */
  dialogLabel?: string;
  /** Optional icon rendered before the title in the header; ignored if `title` is omitted */
  icon?: ReactNode;
  /** Internal padding of the panel body: the same values as `Card`'s `padding` prop. The header's title starts where the padded content does */
  padding?: CardPadding;
  /** Which edge the panel slides in from */
  placement: DrawerPlacement;
  /**
   * Whether a dimmed backdrop covers the screen, blocks interaction with it, and closes the drawer when
   * tapped, in a React Native `Modal`. Defaults to true. Set false for a panel that sits over the screen
   * without blocking it (it is drawn inside its parent, which should fill the screen, and has no back
   * button handling).
   */
  backdrop?: boolean;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof drawer>;
  /**
   * Panel content. Text you pass straight in (a string or a number, alone or in a list or a fragment) is drawn
   * in a `Text` with the on-surface color and the body type. A `Text` of your own cannot inherit them, because
   * React Native has no inheritance: give it its own color.
   */
  children: ReactNode;
}

const PLACEMENT_KEYS = {
  top: "placementTop",
  right: "placementRight",
  bottom: "placementBottom",
  left: "placementLeft",
} as const;

/** The screen edges each panel touches: the ones whose inset pads its content. */
const PANEL_EDGES = {
  top: ["top", "left", "right"],
  right: ["top", "right", "bottom"],
  bottom: ["bottom", "left", "right"],
  left: ["top", "left", "bottom"],
} as const satisfies Record<
  DrawerPlacement,
  readonly ("top" | "right" | "bottom" | "left")[]
>;

/**
 * The React Native renderer of Drawer: the same block as the web one, with the same props except
 * `headingLevel` (React Native has one heading role). With a `backdrop` it is a React Native `Modal`: the
 * Android back button and a tap on the backdrop call `onClose`, and a screen reader stays inside the panel;
 * the modal fades in unless the device asks for reduced motion, and does not animate until the device has
 * answered (the first one the app opens). The panel is drawn here rather than by `Card`.
 *
 * The drawer's name is the `accessibilityLabel` you pass, else the `title`, else `dialogLabel` ("Dialog").
 * Content or an icon given as text is drawn in a `Text` of the drawer's own; any other node is rendered as it is.
 *
 * Safe area: the panel reaches the edges of the screen it touches (under the status bar too, the iOS look) and
 * its content keeps clear of the notch, the status bar and the home indicator: the insets of
 * `react-native-safe-area-context` (the app's `SafeAreaProvider`) on those edges are the panel's padding. An
 * edge's own padding on the panel in `styles` still wins (`paddingTop`, not the `padding` shorthand, which
 * React Native ranks below it), and without the library or its provider the panel has no padding, as before. A
 * drawer without a backdrop takes the same insets, so where its parent is already inside the safe area, set
 * those edges to 0. A toast shown while a drawer with a
 * backdrop is open is drawn above it, and so is a tooltip inside it.
 */
export const Drawer = ({
  onClose,
  title,
  closeLabel = "Close",
  dialogLabel = "Dialog",
  icon,
  padding = "none",
  placement,
  backdrop = true,
  style,
  styles,
  accessibilityLabel,
  children,
  ...rest
}: DrawerProps) => {
  const hasHeader = title !== undefined;
  const reducedMotion = useReducedMotion();
  const safeArea = useSafeArea();
  const [rootProps, childProps] = useBlock(
    drawer,
    {
      [PLACEMENT_KEYS[placement]]: true,
      paddingNone: padding === "none",
      paddingSm: padding === "sm",
      paddingMd: padding === "md",
      paddingLg: padding === "lg",
    },
    { style, styles },
  );
  // the insets of the edges the panel touches; the panel's own padding in `styles` wins over them
  const panelInsets = Object.fromEntries(
    PANEL_EDGES[placement]
      .filter((edge) => safeArea[edge] > 0)
      .map((edge) => [
        `padding${edge[0]?.toUpperCase()}${edge.slice(1)}`,
        safeArea[edge],
      ]),
  );

  const root = (
    <View
      {...rest}
      {...rootProps}
      role="dialog"
      accessibilityViewIsModal={backdrop}
      pointerEvents={backdrop ? "auto" : "box-none"}
      accessibilityLabel={accessibilityLabel ?? title ?? dialogLabel}
    >
      {backdrop && (
        <Pressable
          {...childProps("backdrop")}
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
        />
      )}
      <View {...childProps("panel", { baseStyle: panelInsets })}>
        {hasHeader && (
          <View {...childProps("header")}>
            <View {...childProps("heading")}>
              {holdsText(icon) ? (
                <Text {...childProps("icon")}>{icon}</Text>
              ) : (
                icon
              )}
              <Text {...childProps("title")} role="heading" numberOfLines={1}>
                {title}
              </Text>
            </View>
            <Pressable
              {...childProps("close")}
              role="button"
              accessibilityLabel={closeLabel}
              onPress={onClose}
            >
              <Text
                {...childProps("closeGlyph")}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                {"✕"}
              </Text>
            </Pressable>
          </View>
        )}
        <ScrollView>
          <View {...childProps("body")}>
            {holdsText(children) ? (
              <Text {...childProps("bodyText")}>{children}</Text>
            ) : (
              children
            )}
          </View>
        </ScrollView>
      </View>
      {/* a drawer with a backdrop is a window of its own: the layer a toast or a tooltip is drawn in while it is open */}
      {backdrop && <OverlayHost />}
    </View>
  );

  return backdrop ? (
    <OverlayWindow
      transparent
      visible
      statusBarTranslucent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onClose}
    >
      {root}
    </OverlayWindow>
  ) : (
    root
  );
};
