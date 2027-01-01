import { getClassName } from "@behivetech/get-class-name";
import type { FixtureCardProps } from "./fixture-card-props.js";

/**
 * The fixture written the way a component is written today, with `getClassName`. Kept beside
 * `fixture-block-card.tsx` so a test can render both with the same props and compare the markup.
 */
export const FixtureCard = ({
  padding = "none",
  icon,
  title,
  action,
  interactive = false,
  scrollableBody = false,
  className,
  children,
}: FixtureCardProps) => {
  const [rootClass, getChildClass] = getClassName({
    className,
    rootClass: "BHT__FixtureCard",
    modifiers: {
      [`padding-${padding}`]: true,
      interactive,
      "scrollable-body": scrollableBody,
    },
  });

  return (
    <div className={rootClass}>
      <div className={getChildClass("header")}>
        <span className={getChildClass("heading")}>
          <span className={getChildClass("icon")}>{icon}</span>
          <h3 className={getChildClass("title")}>{title}</h3>
        </span>
        <span className={getChildClass("action")}>{action}</span>
      </div>
      <div className={getChildClass("body-padding")}>{children}</div>
    </div>
  );
};
