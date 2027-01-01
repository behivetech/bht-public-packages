import { Card } from "@behivetech/atoms.card";
import { canEncodeQr, QrCode } from "@behivetech/atoms.qr-code";
import {
  holdsText,
  useBlock,
  type StylesFor,
} from "@behivetech/blocks.core/native";
import { type ReactNode } from "react";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { qrCard } from "./qr-card.block.native";

export interface QrCardProps extends Omit<ViewProps, "style"> {
  /** Optional small line above the title, clamped at one line. Drawn inside a `Text`, like the title. */
  topName?: ReactNode;
  /** Card title, clamped at two lines. It is the card's heading. Drawn inside a `Text`, so pass text or inline nodes. */
  title: ReactNode;
  /** Optional blurb under the title, clamped at three lines. Drawn inside a `Text`, like the title. */
  description?: ReactNode;
  /**
   * The address the QR code encodes, in full. It is also the code's accessible
   * name, and it is printed under the code without its `https://`.
   */
  url: string;
  /**
   * The code's accessible name. Defaults to `url`, then a plain-text `title`,
   * then "QR code". Pass your translated text when `url` can be empty or
   * unencodable, so the invalid-value box has a name in your language.
   */
  label?: string;
  /** Optional line at the card's foot over a rule, such as the house name or a Wi-Fi hint */
  footer?: ReactNode;
  /** The smaller card: smaller type and a code that defaults to `13`. Its 3.5 x 5.25 in print size is the web's. */
  compact?: boolean;
  /** Width and height of the QR code in rem (16 dp each), capped at the card's body width. Defaults to `15`, or `13` when `compact`. */
  size?: number;
  /** Additional styles, appended after the block's own */
  style?: StyleProp<ViewStyle>;
  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof qrCard>;
}

const DEFAULT_SIZE = 15;
const COMPACT_SIZE = 13;
const DEFAULT_LABEL = "QR code";
const PROTOCOL_PATTERN = /^https?:\/\//i;
const TOP_LINES = 1;
const TITLE_LINES = 2;
const DESCRIPTION_LINES = 3;
const URL_LINES = 2;

/**
 * The React Native renderer of QrCard: the same block as the web one, built on the native `Card` and
 * `QrCode`. It takes the web's props except `headingLevel` (React Native has one heading role, so the title is
 * a `heading`); the print layout of the web is not part of it. The footer is wrapped in a `Text` when it is
 * text or a number, and rendered as it is otherwise.
 */
export const QrCard = ({
  topName,
  title,
  description,
  url,
  label,
  footer,
  compact = false,
  size = compact ? COMPACT_SIZE : DEFAULT_SIZE,
  style,
  styles,
  ...rest
}: QrCardProps) => {
  // Never an empty name: fall back to the address, then a plain-text title, then a generic name.
  const codeName =
    label || url || (typeof title === "string" && title) || DEFAULT_LABEL;
  const [rootProps, childProps] = useBlock(
    qrCard,
    { compact },
    { style, styles },
  );
  const FooterWrapper = holdsText(footer) ? Text : View;
  // `Card` and `QrCode` read a flat style, so each gets the block's own, flattened
  const cardProps = {
    ...rootProps,
    style: StyleSheet.flatten(rootProps.style),
  };
  const qrProps = childProps("qr");
  const codeProps = { ...qrProps, style: StyleSheet.flatten(qrProps.style) };

  return (
    <Card {...rest} {...cardProps} padding="lg">
      <View {...childProps("content")}>
        {topName !== undefined && (
          <Text {...childProps("top")} numberOfLines={TOP_LINES}>
            {topName}
          </Text>
        )}
        <Text
          {...childProps("title")}
          role="heading"
          numberOfLines={TITLE_LINES}
        >
          {title}
        </Text>
        {description !== undefined && (
          <Text
            {...childProps("description")}
            numberOfLines={DESCRIPTION_LINES}
          >
            {description}
          </Text>
        )}
        <View {...childProps("code")}>
          <QrCode {...codeProps} value={url} label={codeName} size={size} />
          {url !== "" && canEncodeQr(url) && (
            <Text {...childProps("url")} numberOfLines={URL_LINES}>
              {url.replace(PROTOCOL_PATTERN, "")}
            </Text>
          )}
        </View>
        {footer !== undefined && (
          <FooterWrapper {...childProps("footer")}>{footer}</FooterWrapper>
        )}
      </View>
    </Card>
  );
};
