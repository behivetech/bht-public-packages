import {
  holdsText,
  OverlayHost,
  OverlayWindow,
  useBlock,
  useReducedMotion,
  useSafeArea,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode, useId } from "react";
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
import { modal } from "./modal.block.native";
import type { ModalSize } from "./modal";

// The type the web renderer owns, re-exported so the native entry declares the same name. A native file's
// import of its own stem means the web file in the native declarations (`emitNativeDeclarations`).
export type { ModalSize } from "./modal";

export interface ModalProps extends Omit<
  ViewProps,
  "style" | "children" | "role"
> {
  /** Called when the modal is dismissed (a tap on the backdrop, the Android back button, or the close button) */
  onClose: () => void;
  /** Optional header title; omit to render no header and no close button (a fullscreen modal always has its close button) */
  title?: ReactNode;
  /** `default` is a panel centered on a dimmed backdrop; `fullscreen` fills the screen with a top bar */
  size?: ModalSize;
  /** Accessible name of the close button, for translation; defaults to "Close" */
  closeLabel?: string;
  /** Accessible name of a modal that has no `title` and no `accessibilityLabel`, for translation; defaults to "Dialog" */
  dialogLabel?: string;
  /** The role announced: `dialog`, or `alertdialog` for a modal that interrupts to ask for an answer (a confirmation); defaults to `dialog` */
  role?: "dialog" | "alertdialog";
  /** Optional icon rendered before the title in the header; ignored if `title` is omitted */
  icon?: ReactNode;
  /** Internal padding of the body: the same values as `Card`'s `padding` prop. The header's title starts where the padded content does */
  padding?: CardPadding;
  /** Action buttons kept below the content while the content scrolls. Ignored by `size="fullscreen"` */
  footer?: ReactNode;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof modal>;
  /**
   * Dialog content. Text you pass straight in (a string or a number, alone or in a list or a fragment) is drawn
   * in a `Text` with the on-surface color and the body type. A `Text` of your own cannot inherit them, because
   * React Native has no inheritance: give it its own color.
   */
  children: ReactNode;
}

const hasContent = (node: ReactNode) =>
  node !== undefined && node !== null && node !== false;

/**
 * The React Native renderer of Modal: the same block as the web one, drawn in React Native's `Modal`, so the
 * rest of the screen is blocked, the Android back button and a tap on the backdrop call `onClose`, and a
 * screen reader stays inside the dialog. The panel is drawn here rather than by `Card`. It takes the web's
 * props except `onCloseAutoFocus` (focus is not returned to an element) and `headingLevel` (React Native has
 * one heading role), and adds `role`; a modal fades in unless the device asks for reduced motion, and does not
 * animate until the device has answered (the first one the app opens).
 *
 * The dialog's name is the `accessibilityLabel` you pass, else a `title` that is a string, else `dialogLabel`
 * ("Dialog"). A `title` that is a node (a `FormattedMessage`) names the dialog on Android only, through
 * `accessibilityLabelledBy`: on iOS, pass an `accessibilityLabel` too.
 *
 * Content, a footer or an icon given as text is drawn in a `Text` of the dialog's own; any other node is
 * rendered as it is.
 *
 * Safe area: the modal fills the screen and keeps its content clear of the notch, the status bar and the home
 * indicator: the insets of `react-native-safe-area-context` (the app's `SafeAreaProvider`) are the padding of
 * the whole-screen layer the panel sits in, so a fullscreen modal's top bar starts below the status bar. An
 * edge's own padding in `style` still wins (`paddingTop`, not the `padding` shorthand, which React Native ranks
 * below it), and without the library or its provider the modal fills the screen as before. A toast shown while
 * the modal is open is drawn above it, and so is a tooltip inside it.
 */
export const Modal = ({
  onClose,
  title,
  icon,
  padding,
  size = "default",
  closeLabel = "Close",
  dialogLabel = "Dialog",
  role = "dialog",
  footer,
  style,
  styles,
  accessibilityLabel,
  children,
  ...rest
}: ModalProps) => {
  const isFullscreen = size === "fullscreen";
  const hasFooter = hasContent(footer);
  const hasHeader = hasContent(title);
  const titleId = useId();
  const reducedMotion = useReducedMotion();
  // a fullscreen modal has no panel to pad: its top bar keeps its own padding
  const panelPadding = isFullscreen ? "none" : (padding ?? "none");
  const safeArea = useSafeArea();
  const [rootProps, childProps] = useBlock(
    modal,
    {
      fullscreen: isFullscreen,
      paddingNone: panelPadding === "none",
      paddingSm: panelPadding === "sm",
      paddingMd: panelPadding === "md",
      paddingLg: panelPadding === "lg",
    },
    // the insets first, so a padding in the consumer's `style` wins
    { style: [safeArea.padding, style], styles },
  );
  // the label you pass wins; a node title can only name the dialog by reference, on Android
  const label =
    accessibilityLabel ?? (typeof title === "string" ? title : undefined);
  const name =
    label === undefined && hasHeader
      ? { accessibilityLabelledBy: titleId }
      : { accessibilityLabel: label ?? dialogLabel };
  // Raw text renders only inside a `Text` on native, and nothing inherits a color: the dialog draws it.
  const text = (node: ReactNode) =>
    holdsText(node) ? <Text {...childProps("contentText")}>{node}</Text> : node;

  const closeButton = (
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
  );
  const titleText = hasHeader && (
    <Text
      {...childProps("topBarTitle")}
      nativeID={titleId}
      // a fullscreen modal's title is not a heading, as on the web
      role={isFullscreen ? undefined : "heading"}
      numberOfLines={1}
    >
      {title}
    </Text>
  );
  const fullscreenContent = (
    <>
      <View {...childProps("topBar")}>
        <View {...childProps("heading")}>{titleText}</View>
        {closeButton}
      </View>
      <View {...childProps("stage")}>{text(children)}</View>
    </>
  );
  const panel = (
    <View {...childProps("panel")}>
      {hasHeader && (
        <View {...childProps("topBar")}>
          <View {...childProps("heading")}>
            {hasContent(icon) &&
              (holdsText(icon) ? (
                <Text {...childProps("icon")}>{icon}</Text>
              ) : (
                icon
              ))}
            {titleText}
          </View>
          {closeButton}
        </View>
      )}
      <ScrollView>
        <View {...childProps("content")}>{text(children)}</View>
      </ScrollView>
      {hasFooter && <View {...childProps("footer")}>{text(footer)}</View>}
    </View>
  );

  return (
    <OverlayWindow
      transparent
      visible
      statusBarTranslucent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onClose}
    >
      <View
        {...rest}
        {...rootProps}
        {...name}
        role={role}
        accessibilityViewIsModal
      >
        {!isFullscreen && (
          <Pressable
            {...childProps("backdrop")}
            accessible={false}
            importantForAccessibility="no"
            onPress={onClose}
          />
        )}
        {isFullscreen ? fullscreenContent : panel}
        {/* the layer a toast or a tooltip is drawn in while the modal is open: inside the dialog, so a screen reader reaches it */}
        <OverlayHost />
      </View>
    </OverlayWindow>
  );
};
