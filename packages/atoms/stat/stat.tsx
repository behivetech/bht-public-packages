import { type HTMLAttributes } from "react";

import "./stat.block.css";
import { useBlock, type StylesFor } from "@behivetech/blocks.core";
import { stat } from "./stat.block.web";

export interface StatProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "prefix"
> {
  /** Descriptive label shown above the value */
  label: string;
  /** The primary metric to display */
  value: string | number;
  /** Optional prefix rendered before the value (e.g. "$") */
  prefix?: React.ReactNode;
  /** Optional suffix rendered after the value (e.g. "%", "ms") */
  suffix?: React.ReactNode;
  /** Additional class names to merge with the component root element */
  className?: string;

  /** An override block made with `defineBlock`, typed to this component's children and variants; it wins over the block's own styles. */
  styles?: StylesFor<typeof stat>;
}

export const Stat = ({
  label,
  value,
  prefix,
  suffix,
  className,
  styles,
  ...rest
}: StatProps) => {
  const [rootProps, childProps] = useBlock(stat, {}, { className, styles });

  return (
    <div {...rest} {...rootProps}>
      <span {...childProps("label")}>{label}</span>
      <div {...childProps("valueRow")}>
        {prefix && <span {...childProps("prefix")}>{prefix}</span>}
        <span {...childProps("value")}>{value}</span>
        {suffix && <span {...childProps("suffix")}>{suffix}</span>}
      </div>
    </div>
  );
};
