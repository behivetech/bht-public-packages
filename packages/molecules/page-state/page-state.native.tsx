import { Spinner } from "@behivetech/atoms.spinner";
import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import {
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  Text,
  View,
  type HostInstance,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { pageState } from "./page-state.block.native";

export type PageStateVariant =
  "loading" | "error" | "no-access" | "not-found" | "empty";

/** Declared so the native entry exports the web's names; React Native has one heading role, so no prop takes it. */
export type PageStateHeadingLevel = 1 | 2 | 3;

export interface PageStateProps extends Omit<ViewProps, "style"> {
  /** Which page state this is: "loading" (a spinner and text, for a page whose shape is not known yet), "error", "no-access", "not-found" or "empty" */
  variant: PageStateVariant;
  /** Headline that says what happened; for "loading" it is the text announced and shown beside the spinner */
  title: string;
  /** Optional sentence that says why and what the reader can do */
  description?: ReactNode;
  /** Icon in the tinted disc above the title, for every variant but "loading"; decorative */
  icon?: ReactNode;
  /** A support reference the reader can quote, for example "Reference: 7f3a9c"; shown under the description, for "error" */
  reference?: ReactNode;
  /** Actions under the text, usually a `Button` and a `Link`; for "error" a retry, for "empty" the add action */
  actions?: ReactNode;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof pageState>;
}

const VARIANT_KEYS = {
  loading: "variantLoading",
  error: "variantError",
  "no-access": "variantNoAccess",
  "not-found": "variantNotFound",
  empty: "variantEmpty",
} as const;

/**
 * The React Native renderer of PageState: the same block as the web one, with the same props except
 * `headingLevel` (React Native has one heading role, so the title is a `heading`). The "error" variant moves
 * the screen reader's focus to its title when it appears; "loading" is a polite live region (and, on iOS,
 * which does not speak a live region, an announcement). The icon is decorative and hidden from assistive
 * technology. A `description`, `reference`, `icon` or `actions` given as text or a number is wrapped in a
 * `Text`; any other node is rendered as it is.
 */
export const PageState = ({
  variant,
  title,
  description,
  icon,
  reference,
  actions,
  style,
  styles,
  ...rest
}: PageStateProps) => {
  const titleRef = useRef<HostInstance>(null);
  const [rootProps, childProps] = useBlock(
    pageState,
    { [VARIANT_KEYS[variant]]: true },
    { style, styles },
  );
  const isLoading = variant === "loading";
  const movesFocus = variant === "error";
  const IconWrapper = holdsText(icon) ? Text : View;
  const ActionsWrapper = holdsText(actions) ? Text : View;
  // A native icon has no text color to inherit (the web's inherits the disc's), so an element that sets no
  // `color` of its own is given the disc's. Text takes it from the wrapper.
  const { color: tint } = StyleSheet.flatten(childProps("icon").style) as {
    color?: string;
  };
  const tinted =
    isValidElement<{ color?: string }>(icon) && icon.props.color === undefined
      ? cloneElement(icon, { color: tint })
      : icon;

  useEffect(() => {
    if (movesFocus && titleRef.current) {
      AccessibilityInfo.sendAccessibilityEvent(titleRef.current, "focus");
    }
  }, [movesFocus]);

  useEffect(() => {
    if (isLoading && Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(title);
    }
  }, [isLoading, title]);

  return (
    <View {...rest} {...rootProps}>
      {isLoading ? (
        <View {...childProps("loading")} accessibilityLiveRegion="polite">
          <Spinner {...childProps("spinner")} label={title} size="lg" />
          <Text
            {...childProps("loadingText")}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {title}
          </Text>
        </View>
      ) : (
        <>
          {icon !== undefined && (
            <IconWrapper
              {...childProps("icon")}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {tinted}
            </IconWrapper>
          )}
          <Text ref={titleRef} {...childProps("title")} role="heading">
            {title}
          </Text>
          {description !== undefined && (
            <Text {...childProps("description")}>{description}</Text>
          )}
          {reference !== undefined && (
            <Text {...childProps("reference")}>{reference}</Text>
          )}
        </>
      )}
      {actions !== undefined && !isLoading && (
        <ActionsWrapper {...childProps("actions")}>{actions}</ActionsWrapper>
      )}
    </View>
  );
};
