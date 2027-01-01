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
import { pageHeader } from "./page-header.block.native";

/** Declared so the native entry exports the web's names; React Native has one heading role, so no prop takes it. */
export type PageHeaderHeadingLevel = 1 | 2 | 3;

export interface PageHeaderProps extends Omit<ViewProps, "style"> {
  /** The page title */
  title: string;
  /** Optional line under the title that says what the page is for */
  description?: ReactNode;
  /** Optional control above the title that goes up one level, usually a `Link` with an arrow icon */
  back?: ReactNode;
  /** Optional actions at the end of the title row, usually a `Button`; on a phone they wrap under the title */
  actions?: ReactNode;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof pageHeader>;
}

/**
 * The React Native renderer of PageHeader: the same block as the web one, with the same props except
 * `headingLevel` (React Native has one heading role, so the title is a `heading`). The
 * `description` is drawn inside a `Text`; a `back` or `actions` given as text is wrapped in a `Text`, and any other node is rendered as it is.
 */
export const PageHeader = ({
  title,
  description,
  back,
  actions,
  style,
  styles,
  ...rest
}: PageHeaderProps) => {
  const [rootProps, childProps] = useBlock(pageHeader, {}, { style, styles });
  const BackWrapper = holdsText(back) ? Text : View;
  const ActionsWrapper = holdsText(actions) ? Text : View;

  return (
    <View {...rest} {...rootProps}>
      {back !== undefined && (
        <BackWrapper {...childProps("back")}>{back}</BackWrapper>
      )}
      <View {...childProps("row")}>
        <View {...childProps("text")}>
          <Text {...childProps("title")} role="heading">
            {title}
          </Text>
          {description !== undefined && (
            <Text {...childProps("description")}>{description}</Text>
          )}
        </View>
        {actions !== undefined && (
          <ActionsWrapper {...childProps("actions")}>{actions}</ActionsWrapper>
        )}
      </View>
    </View>
  );
};
