import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { page } from "./page.block.native";

export interface PageProps extends Omit<ViewProps, "style" | "children"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof page>;
  /**
   * Page content. Text you pass straight in (a string or a number, alone or in a list or a fragment) is drawn in
   * a `Text` with the on-background color and the body type. A `Text` of your own cannot inherit them, because
   * React Native has no inheritance: give it its own color.
   */
  children?: ReactNode;
}

/**
 * The React Native renderer of Page: a `View` that fills the screen it is given. The web's `title` and
 * `description` write the document's `<title>` and `<meta>` tags, which a native screen has none of, so they
 * are not props here: name the screen through your navigator.
 *
 * Safe area: the page fills the screen, so content starts under the status bar. Pass the insets of your
 * safe-area library as padding in `style`; the package depends on none.
 */
export const Page = ({ style, styles, children, ...rest }: PageProps) => {
  const [rootProps, childProps] = useBlock(page, {}, { style, styles });

  return (
    <View {...rest} {...rootProps}>
      {holdsText(children) ? (
        <Text {...childProps("text")}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
};
