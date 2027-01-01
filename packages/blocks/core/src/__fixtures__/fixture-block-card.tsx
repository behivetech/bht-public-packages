// from the package entry, as a consumer imports it: the react-server test follows this graph
import { useBlock } from "../index.js";
import { fixtureCard } from "./fixture-card.block.js";
import type { FixtureCardProps } from "./fixture-card-props.js";

const PADDING_VARIANT = {
  none: "paddingNone",
  sm: "paddingSm",
  md: "paddingMd",
  lg: "paddingLg",
} as const;

/** The fixture written with a block: the same markup as `FixtureCard`, from one `useBlock` call. */
export const FixtureBlockCard = ({
  padding = "none",
  icon,
  title,
  action,
  interactive = false,
  scrollableBody = false,
  className,
  children,
}: FixtureCardProps) => {
  const [rootProps, childProps] = useBlock(
    fixtureCard,
    { [PADDING_VARIANT[padding]]: true, interactive, scrollableBody },
    { className },
  );

  return (
    <div {...rootProps}>
      <div {...childProps("header")}>
        <span {...childProps("heading")}>
          <span {...childProps("icon")}>{icon}</span>
          <h3 {...childProps("title")}>{title}</h3>
        </span>
        <span {...childProps("action")}>{action}</span>
      </div>
      <div {...childProps("bodyPadding")}>{children}</div>
    </div>
  );
};
