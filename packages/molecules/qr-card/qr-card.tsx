import { type ElementType, type HTMLAttributes, type ReactNode } from "react";

import { Card, type CardHeadingLevel } from "@behivetech/atoms.card";
import { canEncodeQr, QrCode } from "@behivetech/atoms.qr-code";
import "./qr-card.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { qrCard } from "./qr-card.block.web";

export interface QrCardProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "onSelect"
> {
  /**
   * Optional small line above the title, clamped at one line, such as the name of the organization or the house.
   * Cards that do not pass it look as before.
   */
  topName?: ReactNode;
  /** Card title, clamped at two lines. It is the card's heading. */
  title: ReactNode;
  /** Optional blurb under the title, clamped at three lines */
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
  /**
   * The smaller card: printed at 3.5 x 5.25 in (four to a Letter sheet) with smaller type, and its code defaults to
   * `13` (about 2.2 in). Off by default: the card prints at 4 x 6 in.
   */
  compact?: boolean;
  /** Width and height of the QR code in rem, capped at the card's body width. Defaults to `15` (2.5 in), or `13` when `compact`. */
  size?: number;
  /** Which heading tag (`h1`-`h6`) wraps the title. Defaults to `3`. */
  headingLevel?: CardHeadingLevel;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof qrCard>;
}

const DEFAULT_SIZE = 15;
const COMPACT_SIZE = 13;
const DEFAULT_LABEL = "QR code";
const PROTOCOL_PATTERN = /^https?:\/\//i;

/**
 * A card with a title, blurb, QR code, the printed address and a footer. On
 * screen it follows the theme and fills its container up to 24rem; printed it
 * is exactly 4 x 6 in (3.5 x 5.25 in when `compact`) on white with no shadow or
 * background, and the page never splits it. The code itself is always black on
 * white.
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
  headingLevel = 3,
  className,
  styles,
  ...rest
}: QrCardProps) => {
  // Never an empty name: fall back to the address, then a plain-text title, then a generic name.
  const codeName =
    label || url || (typeof title === "string" && title) || DEFAULT_LABEL;
  const HeadingTag = `h${headingLevel}` as ElementType;
  const [rootProps, childProps] = useBlock(
    qrCard,
    { compact },
    { className, styles },
  );

  return (
    <Card {...rest} {...rootProps} padding="lg">
      <div {...childProps("content")}>
        {topName !== undefined && <p {...childProps("top")}>{topName}</p>}
        <HeadingTag {...childProps("title")}>{title}</HeadingTag>
        {description !== undefined && (
          <p {...childProps("description")}>{description}</p>
        )}
        <div {...childProps("code")}>
          <QrCode
            {...childProps("qr")}
            value={url}
            label={codeName}
            size={size}
          />
          {url !== "" && canEncodeQr(url) && (
            <p {...childProps("url")}>{url.replace(PROTOCOL_PATTERN, "")}</p>
          )}
        </div>
        {footer !== undefined && <div {...childProps("footer")}>{footer}</div>}
      </div>
    </Card>
  );
};
