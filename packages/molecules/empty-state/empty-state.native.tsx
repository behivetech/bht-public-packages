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
import { emptyState } from "./empty-state.block.native";

export interface EmptyStateProps extends Omit<ViewProps, "style"> {
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof emptyState>;
  /** Icon or illustration shown above the description */
  icon?: ReactNode;
  /** Message explaining the empty state */
  description: ReactNode;
  /** Action content rendered below the description (typically a Button) */
  children?: ReactNode;
}

/**
 * The React Native renderer of EmptyState: the same block as the web one, with the same props. An icon or an
 * action given as text (a string or a number, alone or in a list or a fragment) is wrapped in a `Text`, which
 * takes the block's color and type; any other node is rendered as it is.
 */
export const EmptyState = ({
  style,
  styles,
  icon,
  description,
  children,
  ...rest
}: EmptyStateProps) => {
  const [rootProps, childProps] = useBlock(emptyState, {}, { style, styles });
  const IconWrapper = holdsText(icon) ? Text : View;
  const ActionWrapper = holdsText(children) ? Text : View;

  return (
    <View {...rest} {...rootProps}>
      {icon !== undefined && (
        <IconWrapper {...childProps("icon")}>{icon}</IconWrapper>
      )}
      <Text {...childProps("description")}>{description}</Text>
      {children !== undefined && (
        <ActionWrapper {...childProps("action")}>{children}</ActionWrapper>
      )}
    </View>
  );
};
